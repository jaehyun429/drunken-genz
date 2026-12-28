"""찾아보기 검색 GET /search (기능명세서 19장 POL-29, EXP-03a). 결과는 세 묶음: 공식 활동 / 내용 일치 / Q&A.

   - 남의 경험은 experience_public 뷰(공개 스냅샷)로만 읽는다. 원본 experience 는 읽지 않는다
   - 내 카드와 차단 관계(어느 쪽이든)는 뺀다 (GET /cards 와 같게)
   - 검색어를 로그에 남기지 않는다 (사용자가 친 글이라. 명세 POL-29 는 GA 에도 원문을 안 보낸다)
   - Q&A 를 찾는 것은 화면에 보여주려는 것이고 LLM 입력에는 넣지 않는다 (POL-07)

   ponytail: 내용 일치·Q&A 는 SQL 로 후보를 거른 뒤 파이썬에서 정확히 맞추고 줄 세운다 (흐린 역할로 찾고 걸린 위치를 내야 해서).
   공개 카드 수천 장까지는 괜찮다. 넘으면 검색용 글자 칸을 따로 두고 pg_trgm 인덱스로"""
from __future__ import annotations

import base64
import uuid

import asyncpg

from ..cards.public import BLOCKED_SQL, has_qa_table, qa_count_sql, snapshot_of, to_public_card
from ..constants import (SEARCH_SUGGEST_MAX, SEARCH_SUGGEST_SIMILARITY, SEARCH_EXPERIENCE_COUNT_MIN, SEARCH_PAGE_SIZE, SEARCH_PREVIEW_PER_GROUP,
                         SEARCH_QUERY_MAX_CHARS, SEARCH_QUERY_MIN_CHARS)
from ..errors import AppError
from . import match

GROUPS = ("all", "activities", "content", "qa")


# ---------- cursor (관련도 순이라 몇 번째부터인지만 담는다) ----------

def encode_cursor(offset: int) -> str:
    return base64.urlsafe_b64encode(f"o{offset}".encode()).decode().rstrip("=")


def decode_cursor(cursor: str) -> int:
    try:
        raw = base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)).decode()
        if not raw.startswith("o"):
            raise ValueError
        n = int(raw[1:])
        if n < 0:
            raise ValueError
        return n
    except Exception as e:
        raise AppError("VALIDATION_FAILED", "cursor 가 올바르지 않음", {"field": "cursor"}) from e


def _page(items: list, offset: int, size: int) -> dict:
    part = items[offset:offset + size]
    more = offset + size < len(items)
    return {"items": part, "total": len(items), "next_cursor": encode_cursor(offset + size) if more else None}


# ---------- 공식 활동 ----------

# $1 맞출 글자, $2 초성인지. 이름·별칭은 activity_search_text 로 (activities.py 와 같은 규칙)
# 경험 수는 공개된 기록만 센다 (흐리기와 같은 기준, 12/1). 내 것·차단 관계도 센다 — 숫자일 뿐이라
_ACTIVITIES = r"""
with p as (
  select case when $2 then hangul_initials($1) else $1 end as q
), keyed as (
  select a.*, case when $2 then hangul_initials(activity_search_text(a.name, a.aliases))
                   else activity_search_text(a.name, a.aliases) end as k
  from official_activity a
  where a.status = 'verified'
)
select h.id, h.name, h.organizer, h.genre, h.type,
       (select count(*) from experience_public e
         where e.published_snapshot->'official_activity'->>'id' = h.id::text) as experience_count
from keyed h, p
where strpos(h.k, p.q) > 0
order by strpos(h.k, p.q) = 1 desc, similarity(h.k, p.q) desc, h.name
"""


async def _activities(conn: asyncpg.Connection, key: str, initials: bool) -> list[dict]:
    rows = await conn.fetch(_ACTIVITIES, key, initials)
    out = []
    for r in rows:
        n = int(r["experience_count"])
        out.append({
            "id": str(r["id"]), "name": r["name"], "organizer": r["organizer"],
            "genre": r["genre"], "type": r["type"],
            # 적으면 null → 앱이 숫자 대신 '경험이 아직 적어요' (EXP-03a-②)
            "experience_count": n if n >= SEARCH_EXPERIENCE_COUNT_MIN else None,
            # TODO(기획): 명세의 '역할 수'는 역할이 자유 입력이라 묶는 기준이 없어 안 준다 (19.1 역할 정규화)
            # 별칭으로 걸렸으면 이름에서 굵게 칠할 곳이 없어 빈 목록
            "matches": match.text_matches("name", r["name"], key, initials),
        })
    return out


# 결과가 하나도 없을 때 글자가 비슷한 공식 활동 (EXP-03b-② '혹시 이 활동인가요?', 최대 3개). 초성 검색에는 안 쓴다
_SUGGEST = r"""
select a.id, a.name, a.organizer, a.genre, a.type,
       (select count(*) from experience_public e
         where e.published_snapshot->'official_activity'->>'id' = a.id::text) as experience_count,
       greatest(similarity(activity_search_text(a.name, a.aliases), $1),
                word_similarity($1, activity_search_text(a.name, a.aliases))) as sim
from official_activity a
where a.status = 'verified'
order by sim desc, a.name limit $2
"""


async def _suggestions(conn: asyncpg.Connection, key: str) -> list[dict]:
    rows = await conn.fetch(_SUGGEST, key, SEARCH_SUGGEST_MAX)
    out = []
    for r in rows:
        if r["sim"] < SEARCH_SUGGEST_SIMILARITY:
            continue
        n = int(r["experience_count"])
        out.append({"id": str(r["id"]), "name": r["name"], "organizer": r["organizer"], "genre": r["genre"], "type": r["type"],
                    "experience_count": n if n >= SEARCH_EXPERIENCE_COUNT_MIN else None, "matches": []})
    return out


# ---------- 내용 일치 ----------

# 후보 거르기용 글자: 검색하는 칸을 한 줄로 이어 띄어쓰기를 빼고 소문자로. 역할은 넓힌 직책(role_broad)도 넣는다
# (카드에 보이는 역할은 흐린 뒤에야 정해지므로 둘 다 넣고, 정확한 판단은 match.card_matches 가 한다)
_CONTENT_TEXT = r"""lower(regexp_replace(concat_ws(' ',
  p.published_snapshot->>'activity_name', p.published_snapshot->>'role', p.published_snapshot->>'role_broad',
  p.published_snapshot->>'genre', p.published_snapshot->>'one_liner',
  p.published_snapshot->'did_chips', p.published_snapshot->'custom_chips', p.published_snapshot->'situation_chips',
  p.published_snapshot->'did_notes', p.published_snapshot->'situation_notes'), '\s', '', 'g'))"""


async def _content(conn: asyncpg.Connection, viewer: uuid.UUID, key: str, initials: bool) -> list[dict]:
    text = f"hangul_initials({_CONTENT_TEXT})" if initials else _CONTENT_TEXT
    qa_count = qa_count_sql() if await has_qa_table(conn) else "0"
    rows = await conn.fetch(
        "select p.experience_id, p.user_id, p.published_snapshot, p.published_at, p.accept_questions, p.blur_counts, "
        f"  {qa_count} as qa_count "
        "from experience_public p "
        f"where p.user_id <> $2 and not {BLOCKED_SQL} and p.published_at is not null "
        f"  and strpos({text}, $1) > 0", key, viewer)
    found = []
    for r in rows:
        card = to_public_card(r, viewer)
        if card is None:
            continue
        hits = match.card_matches(card, snapshot_of(r), key, initials)
        if hits:      # 원래 직책으로만 걸리고 카드에는 넓힌 직책이 보이는 경우 등은 여기서 빠진다
            found.append((match.rank_key(hits), -r["published_at"].timestamp(), str(r["experience_id"]),
                          {"card": card, "matches": hits}))
    found.sort(key=lambda x: x[:3])
    return [x[3] for x in found]


# ---------- Q&A ----------

async def _qa(conn: asyncpg.Connection, viewer: uuid.UUID, key: str, initials: bool) -> list[dict]:
    """공개 카드에 달린 Q&A 의 질문·답변 문장에서 찾는다 (EXP-03a-④). 질문자는 익명이라 asker_id 는 안 준다.
       내 카드의 Q&A, 카드 주인이나 질문자가 나와 차단 관계인 것은 뺀다.
       검토 중인 신고는 카드 상세(qa.service.list_for_card)와 같게: 내가 신고했거나 카드 주인이 신고한 질문은 뺀다.
       내가 신고한 답변은 글을 비우고 answer_hidden 을 켠다 (답변 글자로는 안 걸린다) (QA-05-③, 12/28)"""
    if not await has_qa_table(conn):
        return []
    # report 는 소윤 테이블(010). 없는 DB(확인용 페이지 등)에서는 숨길 것이 없다
    reports = await conn.fetchval("select to_regclass('report') is not null")
    q_hidden = ("exists (select 1 from report r where r.qa_id = q.id and r.target = 'question' and r.status = 'pending' "
                "        and (r.reporter_id = $2 or r.reporter_id = p.user_id))") if reports else "false"
    a_hidden = ("exists (select 1 from report r where r.qa_id = q.id and r.target = 'answer' and r.status = 'pending' "
                "        and r.reporter_id = $2)") if reports else "false"
    norm = "lower(regexp_replace(coalesce(q.question, '') || ' ' || coalesce(q.answer, ''), '\\s', '', 'g'))"
    text = f"hangul_initials({norm})" if initials else norm
    rows = await conn.fetch(
        "select q.id, q.question, q.answer, q.answered_at, q.asker_id, q.created_at, "
        f"       p.experience_id, p.user_id, p.published_snapshot, {a_hidden} as answer_hidden "
        "from qa q join experience_public p on p.experience_id = q.experience_id "
        f"where p.user_id <> $2 and not {BLOCKED_SQL} and p.published_at is not null "
        "  and not exists (select 1 from block b where (b.user_id = $2 and b.blocked_id = q.asker_id) "
        "                                        or (b.user_id = q.asker_id and b.blocked_id = $2)) "
        f"  and not {q_hidden} and strpos({text}, $1) > 0 "
        "order by q.created_at desc, q.id", key, viewer)
    out = []
    for r in rows:
        snap = snapshot_of(r)
        if snap is None:
            continue
        answer = None if r["answer_hidden"] else r["answer"]
        hits = (match.text_matches("question", r["question"], key, initials)
                + match.text_matches("answer", answer, key, initials))
        if not hits:
            continue
        out.append({
            "id": str(r["id"]), "experience_id": str(r["experience_id"]),
            "activity_name": snap.get("activity_name"),     # 어느 활동의 경험인지 (EXP-03a-④)
            "question": r["question"], "answer": answer, "answer_hidden": r["answer_hidden"],
            "status": "answered" if r["answer"] is not None else "waiting",
            "is_mine": r["asker_id"] == viewer,
            "matches": hits,
        })
    # 질문에서 걸린 것을 먼저, 그다음 최신 순 (SQL 순서 유지)
    out.sort(key=lambda x: not any(m["field"] == "question" for m in x["matches"]))
    return out


# ---------- 합치기 ----------

async def search(conn: asyncpg.Connection, viewer: uuid.UUID, q: str, group: str | None, cursor: str | None) -> dict:
    group = (group or "all").strip() or "all"
    if group not in GROUPS:
        raise AppError("VALIDATION_FAILED", "group 은 " + " / ".join(GROUPS), {"field": "group"})
    if cursor and group == "all":
        raise AppError("VALIDATION_FAILED", "cursor 는 한 묶음만 볼 때", {"field": "cursor"})
    offset = decode_cursor(cursor) if cursor else 0
    key, initials = match.query_key(q or "")
    if len(key) > SEARCH_QUERY_MAX_CHARS:
        raise AppError("VALIDATION_FAILED", f"검색어는 {SEARCH_QUERY_MAX_CHARS}자까지",
                       {"field": "q", "max": SEARCH_QUERY_MAX_CHARS})

    empty = {"items": [], "total": 0, "next_cursor": None}
    want = GROUPS[1:] if group == "all" else (group,)
    if len(key) < SEARCH_QUERY_MIN_CHARS:      # 앱은 2글자부터 부르지만, 와도 에러 대신 빈 결과
        return {**{g: (empty if g in want else None) for g in GROUPS[1:]}, "suggestions": []}

    size = SEARCH_PREVIEW_PER_GROUP if group == "all" else SEARCH_PAGE_SIZE
    out: dict = {}
    for g in GROUPS[1:]:
        if g not in want:
            out[g] = None
            continue
        if g == "activities":
            items = await _activities(conn, key, initials)
        elif g == "content":
            items = await _content(conn, viewer, key, initials)
        else:
            items = await _qa(conn, viewer, key, initials)
        page = _page(items, offset, size)
        if group == "all":
            page["next_cursor"] = None     # 전체 보기의 '더보기'는 group 을 바꿔 처음부터 부른다
        out[g] = page
    out["suggestions"] = []
    if group == "all" and not initials and all(out[g]["total"] == 0 for g in GROUPS[1:]):
        out["suggestions"] = await _suggestions(conn, key)
    return out
