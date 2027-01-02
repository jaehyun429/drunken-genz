"""활동 페이지 (기능명세서 19장 ACT-01·ACT-01a, POL-28 활동 담기). 재현, 12/28.
   공식 활동 하나의 정보 + 그 활동을 고른 공개 카드(후기) + 그 카드들의 Q&A + 내가 담았는지.
   명세에서 온 것 (12/28 밤에 노션과 다시 맞춤):
   - 공개 기록이 5개 미만이면 후기·Q&A 를 주지 않는다 (ACT-01a-①, POL-18 '활동 단위로 모아 보여주는 곳에서 빠짐').
     few = true, 대신 같은 분야의 공식 활동을 similar 로 (ACT-01a-③)
   - Q&A = 그 카드들에 달린 것. '나도 궁금해요' 많은 순, 같으면 최신순 (ACT-01-⑤, POL-12). 숨김 규칙은 카드 상세와 같음
   - 활동 담기는 한도 없음 (POL-28)
   명세에 없어 임시로 정한 것 (TODO(기획)):
   - 후기 = 그 활동을 공식 활동으로 고른 공개 카드. 명세는 '관련 높은 순'인데 무엇과의 관련인지 없어 최신 공개 순.
     내 카드와 차단 관계는 뺀다 (/cards 와 같음)
   - similar 는 공개 경험이 많은 순으로 ACTIVITY_SIMILAR_MAX 개
   - 경로(POL-30)는 어떤 데이터로 만드는지 미결이라 안 만든다"""
from __future__ import annotations
import uuid

import asyncpg

from ..cards.public import BLOCKED_SQL, has_qa_table, qa_count_sql, snapshot_of, to_public_card
from ..constants import (real_situations, ACTIVITY_GENRE_LIST_MAX, ACTIVITY_PREVIEW, ACTIVITY_SIMILAR_MAX, SEARCH_EXPERIENCE_COUNT_MIN,
                         SEARCH_PAGE_SIZE)
from ..errors import AppError
from ..qa import service as qa_service
from ..search.service import _page, decode_cursor

GROUPS = ("all", "reviews", "qa")
_OF_ACTIVITY = "p.published_snapshot->'official_activity'->>'id' = $1"


async def _activity(conn: asyncpg.Connection, activity_id: uuid.UUID):
    row = await conn.fetchrow("select id, name, organizer, genre, type, url from official_activity "
                              "where id = $1 and status = 'verified'", activity_id)
    if row is None:
        raise AppError("NOT_FOUND", "활동이 없음")
    return row


async def _reviews(conn: asyncpg.Connection, viewer: uuid.UUID, activity_id: uuid.UUID) -> list[dict]:
    qa_count = qa_count_sql() if await has_qa_table(conn) else "0"
    rows = await conn.fetch(
        "select p.experience_id, p.user_id, p.published_snapshot, p.published_at, p.accept_questions, p.blur_counts, "
        f"  {qa_count} as qa_count "
        f"from experience_public p where {_OF_ACTIVITY} and p.user_id <> $2 and not {BLOCKED_SQL} "
        "  and p.published_at is not null order by p.published_at desc, p.experience_id desc", str(activity_id), viewer)
    # 내 기록과 칩이 많이 겹치는 순, 같으면 최신 공개 순 (POL-38, 01/01 지은: 칩끼리만 비교).
    # 견주는 칩은 한 일과 상황. 내 쪽은 내 기록 전체 (기록이 한두 개일 때 순서가 덜 흔들린다). 내 기록이 없으면 최신순 그대로
    mine: set[str] = set()
    for e in await conn.fetch("select did_chips, situation_chips from experience where user_id = $1", viewer):
        mine.update(e["did_chips"] or [])
        mine.update(real_situations(e["situation_chips"]))
    if mine:
        def overlap(r) -> int:
            snap = snapshot_of(r) or {}
            return len(mine & (set(snap.get("did_chips") or []) | set(real_situations(snap.get("situation_chips")))))
        rows = sorted(rows, key=overlap, reverse=True)     # 안정 정렬이라 같은 점수는 최신순이 남는다
    return [c for c in (to_public_card(r, viewer) for r in rows) if c is not None]


_COUNT = "(select count(*) from experience_public p where p.published_snapshot->'official_activity'->>'id' = a.id::text)"


def _brief(r) -> dict:
    n = int(r["n"])
    return {"id": str(r["id"]), "name": r["name"], "organizer": r["organizer"], "genre": r["genre"], "type": r["type"],
            "experience_count": n if n >= SEARCH_EXPERIENCE_COUNT_MIN else None}


async def by_genre(conn: asyncpg.Connection, genre: str, exclude: uuid.UUID | None = None, limit: int = ACTIVITY_GENRE_LIST_MAX) -> list[dict]:
    """한 분야의 공식 활동 (EXP-03-⑥ 분야로 둘러보기, ACT-01a-③ 비슷한 활동). 공개 경험이 많은 순, 같으면 이름순."""
    rows = await conn.fetch(
        f"select a.id, a.name, a.organizer, a.genre, a.type, {_COUNT} as n from official_activity a "
        "where a.status = 'verified' and a.genre = $1 and ($2::uuid is null or a.id <> $2) "
        "order by n desc, a.name limit $3", (genre or "").strip(), exclude, limit)
    return [_brief(r) for r in rows]


async def page(conn: asyncpg.Connection, viewer: uuid.UUID, activity_id: uuid.UUID, group: str | None, cursor: str | None) -> dict:
    """group 이 없거나 all 이면 후기·Q&A 를 2개씩 (ACT-01), reviews / qa 면 그 묶음만 20개씩 (더보기). 검색(GET /search)과 같은 방식."""
    group = (group or "all").strip() or "all"
    if group not in GROUPS:
        raise AppError("VALIDATION_FAILED", "group 은 " + " / ".join(GROUPS), {"field": "group"})
    if cursor and group == "all":
        raise AppError("VALIDATION_FAILED", "cursor 는 한 묶음만 볼 때", {"field": "cursor"})
    offset = decode_cursor(cursor) if cursor else 0
    a = await _activity(conn, activity_id)
    n = await conn.fetchval(f"select count(*) from experience_public p where {_OF_ACTIVITY}", str(activity_id))
    saved = await conn.fetchrow("select notify from saved_activity where user_id = $1 and activity_id = $2", viewer, activity_id)
    size = ACTIVITY_PREVIEW if group == "all" else SEARCH_PAGE_SIZE

    def part(items: list) -> dict:
        out = _page(items, offset, size)
        if group == "all":
            out["next_cursor"] = None       # 더보기는 group 을 바꿔 처음부터 (검색과 같음)
        return out
    few = n < SEARCH_EXPERIENCE_COUNT_MIN
    reviews = qa = None
    similar: list[dict] = []
    if few:
        # 경험이 적은 활동은 모아 보여주지 않는다 (POL-18). 카드 하나하나는 질문의 관련 경험이나 검색으로는 그대로 보인다
        if a["genre"]:
            similar = await by_genre(conn, a["genre"], exclude=activity_id, limit=ACTIVITY_SIMILAR_MAX)
    else:
        if group in ("all", "reviews"):
            reviews = part(await _reviews(conn, viewer, activity_id))
        if group in ("all", "qa"):
            qa = part(await qa_service.list_for_activity(conn, viewer, activity_id) if await has_qa_table(conn) else [])
    return {
        "activity": {"id": str(a["id"]), "name": a["name"], "organizer": a["organizer"], "genre": a["genre"], "type": a["type"],
                     "url": a["url"],   # 01/02 S-07 (소윤): 활동 페이지의 "공식 페이지 보기"
                     "experience_count": n if n >= SEARCH_EXPERIENCE_COUNT_MIN else None},
        "few": few,
        "saved": saved is not None, "notify": bool(saved and saved["notify"]),
        "reviews": reviews, "qa": qa, "similar": similar,
    }


# ---------- 활동 담기 (POL-28) ----------

async def save(conn: asyncpg.Connection, viewer: uuid.UUID, activity_id: uuid.UUID, notify: bool) -> dict:
    """담기. 중복은 안 생기고 이미 담았으면 notify 만 바꾼다. ACT-01a 의 '알려드릴까요? 좋아요'는 notify = true 로 담는 것."""
    await _activity(conn, activity_id)
    await conn.execute(        # 한도 없음 (POL-28)
        "insert into saved_activity (user_id, activity_id, notify) values ($1, $2, $3) "
        "on conflict (user_id, activity_id) do update set notify = excluded.notify", viewer, activity_id, notify)
    return {"activity_id": str(activity_id), "saved": True, "notify": notify}


async def unsave(conn: asyncpg.Connection, viewer: uuid.UUID, activity_id: uuid.UUID) -> dict:
    await conn.execute("delete from saved_activity where user_id = $1 and activity_id = $2", viewer, activity_id)
    return {"activity_id": str(activity_id), "saved": False, "notify": False}


async def saved_list(conn: asyncpg.Connection, viewer: uuid.UUID) -> dict:
    """보관소 '담은 활동'. 최근에 담은 순. 목록에서 내려간(verified 가 아닌) 활동은 뺀다."""
    rows = await conn.fetch(
        "select a.id, a.name, a.organizer, a.genre, a.type, s.notify, s.created_at, "
        "  (select count(*) from experience_public p where p.published_snapshot->'official_activity'->>'id' = a.id::text) as n "
        "from saved_activity s join official_activity a on a.id = s.activity_id "
        "where s.user_id = $1 and a.status = 'verified' order by s.created_at desc, a.id", viewer)
    return {"items": [{"id": str(r["id"]), "name": r["name"], "organizer": r["organizer"], "genre": r["genre"], "type": r["type"],
                       "experience_count": r["n"] if r["n"] >= SEARCH_EXPERIENCE_COUNT_MIN else None,
                       "notify": r["notify"], "saved_at": r["created_at"].isoformat()} for r in rows]}
