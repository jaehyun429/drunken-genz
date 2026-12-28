"""활동 페이지 (기능명세서 19장 ACT-01·ACT-01a, POL-28 활동 담기). 재현, 12/28.
   공식 활동 하나의 정보 + 그 활동을 고른 공개 카드(후기) + 그 카드들의 Q&A + 내가 담았는지.
   명세에 화면 순서만 있어 12/28 에 임시로 정한 것 (TODO(기획), constants.ACTIVITY_*):
   - 후기 = 그 활동을 공식 활동으로 고른 공개 카드. 최신 공개 순. 내 카드와 차단 관계는 뺀다 (/cards 와 같음)
   - 경험 수는 공개된 기록만 세고 5개 미만이면 null (검색과 같음). few = 5개 미만 → ACT-01a '경험이 아직 적어요'
   - Q&A = 그 카드들에 달린 것. 답변 있는 것 먼저. 숨김 규칙은 카드 상세와 같음
   - 경로(POL-30)는 어떤 데이터로 만드는지 미결이라 안 만든다"""
from __future__ import annotations
import uuid

import asyncpg

from ..cards.public import BLOCKED_SQL, has_qa_table, qa_count_sql, to_public_card
from ..constants import ACTIVITY_PREVIEW, ACTIVITY_SAVE_MAX, SEARCH_EXPERIENCE_COUNT_MIN, SEARCH_PAGE_SIZE
from ..errors import AppError
from ..qa import service as qa_service
from ..search.service import _page, decode_cursor

GROUPS = ("all", "reviews", "qa")
_OF_ACTIVITY = "p.published_snapshot->'official_activity'->>'id' = $1"


async def _activity(conn: asyncpg.Connection, activity_id: uuid.UUID):
    row = await conn.fetchrow("select id, name, organizer, genre, type from official_activity "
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
    return [c for c in (to_public_card(r, viewer) for r in rows) if c is not None]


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
    reviews = part(await _reviews(conn, viewer, activity_id)) if group in ("all", "reviews") else None
    qa = None
    if group in ("all", "qa"):
        qa = part(await qa_service.list_for_activity(conn, viewer, activity_id) if await has_qa_table(conn) else [])
    return {
        "activity": {"id": str(a["id"]), "name": a["name"], "organizer": a["organizer"], "genre": a["genre"], "type": a["type"],
                     "experience_count": n if n >= SEARCH_EXPERIENCE_COUNT_MIN else None},
        "few": n < SEARCH_EXPERIENCE_COUNT_MIN,
        "saved": saved is not None, "notify": bool(saved and saved["notify"]),
        "reviews": reviews, "qa": qa,
    }


# ---------- 활동 담기 (POL-28) ----------

async def save(conn: asyncpg.Connection, viewer: uuid.UUID, activity_id: uuid.UUID, notify: bool) -> dict:
    """담기. 이미 담았으면 notify 만 바꾼다. ACT-01a 의 '알려드릴까요? 좋아요'는 notify = true 로 담는 것."""
    await _activity(conn, activity_id)
    async with conn.transaction():
        await conn.execute("select pg_advisory_xact_lock(hashtextextended($1, 0))", f"saved_activity:{viewer}")
        have = await conn.fetchval("select count(*) from saved_activity where user_id = $1 and activity_id <> $2", viewer, activity_id)
        if have >= ACTIVITY_SAVE_MAX:
            raise AppError("ACTIVITY_SAVE_LIMIT", f"활동 담기는 {ACTIVITY_SAVE_MAX}개까지", {"limit": ACTIVITY_SAVE_MAX})
        await conn.execute(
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
