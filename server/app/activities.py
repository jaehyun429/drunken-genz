"""공식 활동 검색 (소윤, REC-01). 결정: docs/결정_01_공식활동.md
   - 공식(verified) 활동만 검색된다. 목록은 소윤이 직접 넣고, 사용자 등록·사용자 입력 묶기는 안 함 (11/18)
   - 검색: 이름+별칭을 소문자·띄어쓰기 없앤 글자에서 포함 검색 → 앞부분 일치, 비슷한 정도(pg_trgm) 순
   - 초성: 검색어에 ㄱ~ㅎ 이 있으면 초성끼리 비교 (줄임말은 별칭으로)
   - 기수는 목록에 없다. 활동마다 한 줄이고, 사용자가 기록할 때 experience.official_period(1~99)로 고른다 (11/20)"""
from __future__ import annotations

import asyncio
import re
import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from . import db
from .auth import current_user_id
from .constants import (ACTIVITY_RECORD_COUNT_MIN, ACTIVITY_SEARCH_LIMIT, ACTIVITY_SEARCH_MIN_CHARS,
                        GENRE_SUGGEST_CACHE_MAX, GENRE_SUGGEST_PROMPT, GENRE_SUGGEST_TIMEOUT_S)
from .llm.client import complete_json, load_prompt
from .publish.snapshot import ROLE_BROAD_BY_GENRE

router = APIRouter(tags=["activities"])


def search_text(s: str) -> str:
    """db 함수 activity_search_text 와 같은 규칙 (소문자, 띄어쓰기 없앰)."""
    return re.sub(r"\s", "", s).lower()


def has_initials(s: str) -> bool:
    """검색어에 초성(ㄱ~ㅎ)이 섞여 있으면 초성 검색. "ㅊㅇㅂㄹㅎ", 입력 중인 "취ㅇ" 둘 다."""
    return re.search(r"[ㄱ-ㅎ]", s) is not None


# $1 검색 글자(정리됨), $2 초성 검색인지, $3 개수
# 초성 검색이면 검색어·활동 이름 둘 다 hangul_initials 로 바꿔서 비교 ("취ㅇ" → "ㅊㅇ")
# ponytail: 포함 여부를 strpos 로 봐서 trigram 인덱스를 안 탐. 공식 활동 수백 개라 괜찮음. 수만 개면 인덱스 쓰는 like 로
_SEARCH = r"""
with p as (
  select case when $2 then hangul_initials($1) else $1 end as q
), keyed as (
  select a.*, case when $2 then hangul_initials(activity_search_text(a.name, a.aliases))
                   else activity_search_text(a.name, a.aliases) end as k
  from official_activity a
  where a.status = 'verified'
)
select h.id, h.name, h.organizer, h.genre, h.type,
       (select count(*) from experience e where e.official_activity_id = h.id) as record_count,
       exists (select 1 from official_activity_org o where o.activity_id = h.id) as has_orgs
from keyed h, p
where strpos(h.k, p.q) > 0
order by strpos(h.k, p.q) = 1 desc, similarity(h.k, p.q) desc, h.name
limit $3
"""


def _item(r) -> dict:
    n = r["record_count"]
    return {"id": str(r["id"]), "name": r["name"], "organizer": r["organizer"],
            "record_count": n if n >= ACTIVITY_RECORD_COUNT_MIN else None,
            # 아래는 명세 1.8 에 더한 것 (필드 추가는 호환 규칙상 자유)
            "genre": r["genre"], "type": r["type"],
            "has_orgs": r["has_orgs"]}     # 11/29: true 면 앱이 운영기관 칸을 띄움 (GET /activities/{id}/orgs)


@router.get("/activities/search")
async def search(q: str = "", _: uuid.UUID = Depends(current_user_id)):
    t = search_text(q)
    if len(t) < ACTIVITY_SEARCH_MIN_CHARS:
        return {"items": []}       # 앱은 2글자부터 부르지만, 와도 에러 대신 빈 목록
    async with db.pool().acquire() as conn:
        rows = await conn.fetch(_SEARCH, t, has_initials(t), ACTIVITY_SEARCH_LIMIT)
    return {"items": [_item(r) for r in rows]}


@router.get("/activities/{activity_id}/orgs")
async def orgs(activity_id: uuid.UUID, _: uuid.UUID = Depends(current_user_id)):
    """운영기관 목록 (11/29 지은 2장). 고른 공식 활동이 has_orgs 일 때 앱이 부름. 없으면 빈 목록."""
    async with db.pool().acquire() as conn:
        rows = await conn.fetch("select id, name from official_activity_org where activity_id = $1 order by name", activity_id)
    return {"items": [{"id": str(r["id"]), "name": r["name"]} for r in rows]}


# ---------- 분야 추천 (기록 2단계에서 분야를 미리 골라 줌) ----------
GENRES = tuple(ROLE_BROAD_BY_GENRE)     # 분야 9개. db check 와 같은 글자
_genre_cache: dict[str, str | None] = {}


class SuggestGenreReq(BaseModel):
    official_activity_id: uuid.UUID | None = None
    activity_name: str = ""


async def _llm_genre(name: str) -> str | None:
    """② 공식 활동이 없을 때만. 캐시, GENRE_SUGGEST_TIMEOUT_S 넘거나 실패하면 None (추천 안 함)."""
    key = search_text(name)
    if len(key) < ACTIVITY_SEARCH_MIN_CHARS:
        return None
    if key in _genre_cache:
        return _genre_cache[key]
    _, prompt = load_prompt(GENRE_SUGGEST_PROMPT)
    schema = {"type": "object", "additionalProperties": False, "required": ["genre"],
              "properties": {"genre": {"type": "string", "enum": [*GENRES, "모름"]}}}
    try:
        res = await asyncio.wait_for(complete_json(prompt, f"활동 이름: {name}", schema, max_tokens=64, max_attempts=1),
                                     GENRE_SUGGEST_TIMEOUT_S)
        genre = res.data.get("genre")
        genre = genre if genre in GENRES else None
    except Exception:  # noqa: BLE001 — 추천은 없어도 됨. 앱은 그냥 사용자가 고름
        return None
    if len(_genre_cache) >= GENRE_SUGGEST_CACHE_MAX:   # ponytail: 꽉 차면 통째로 비움. 적중률이 문제 되면 LRU
        _genre_cache.clear()
    _genre_cache[key] = genre
    return genre


@router.post("/activities/suggest-genre")
async def suggest_genre(body: SuggestGenreReq, _: uuid.UUID = Depends(current_user_id)):
    """① 공식 활동을 골랐으면 그 활동의 분야·유형. ② 아니면 활동 이름으로 LLM 추천 (분야만).
       {"genre": "..." | null, "type": "..." | null, "source": "official" | "ai" | null}"""
    if body.official_activity_id:
        async with db.pool().acquire() as conn:
            r = await conn.fetchrow("select genre, type from official_activity where id = $1 and status = 'verified'",
                                    body.official_activity_id)
        if r and (r["genre"] or r["type"]):
            return {"genre": r["genre"], "type": r["type"], "source": "official"}
    genre = await _llm_genre(body.activity_name)
    return {"genre": genre, "type": None, "source": "ai" if genre else None}
