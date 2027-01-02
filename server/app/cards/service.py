"""탐색·카드·반응 (API 명세 2부 탐색·카드). 남의 카드는 experience_public 뷰로만 읽는다.
   여기서 읽는 Q&A·반응은 화면에 보여주려는 것이고 LLM 입력에는 넣지 않는다 (POL-07)."""
from __future__ import annotations
import base64
import uuid
from datetime import datetime

import asyncpg

from ..constants import (CARDS_GENRE_MAX, CARDS_PAGE_SIZE, HELPFUL_CHIPS, HELPFUL_OTHER, HELPFUL_TEXT_MAX, REACH_FREQUENT_MAX,
                         REACH_FREQUENT_MIN, REACTION_CHIPS, REACTION_HELPFUL, REACTION_NOTE_MAX)
from ..errors import AppError
from ..notifications import service as notify
from ..qa import service as qa_service
from .public import BLOCKED_SQL, fetch_public_rows, has_qa_table, qa_count_sql, snapshot_of, to_public_card

ROLE_FILTERS = ("same", "different")
# 역할은 자유 입력이라 띄어쓰기·대소문자만 무시하고 같은지 본다 (related.service._norm 과 같은 기준)
_ROLE_SQL = r"lower(regexp_replace(coalesce(p.published_snapshot->>'role', ''), '\s', '', 'g'))"


def _norm(s) -> str:
    return "".join(str(s or "").split()).lower()


# ---------- cursor ----------

def encode_cursor(published_at: datetime, experience_id: uuid.UUID) -> str:
    return base64.urlsafe_b64encode(f"{published_at.isoformat()}|{experience_id}".encode()).decode().rstrip("=")


def decode_cursor(cursor: str) -> tuple[datetime, uuid.UUID]:
    try:
        raw = base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)).decode()
        at, eid = raw.split("|")
        at = datetime.fromisoformat(at)
        if at.tzinfo is None:
            raise ValueError("시간대 없음")
        return at, uuid.UUID(eid)
    except Exception as e:   # 앱이 받은 값을 그대로 돌려주는 것이라 깨진 값은 전부 같은 400
        raise AppError("VALIDATION_FAILED", "cursor 가 올바르지 않음", {"field": "cursor"}) from e


# ---------- GET /cards ----------

async def list_cards(conn: asyncpg.Connection, viewer: uuid.UUID, *, genre: str | None, role_filter: str | None,
                     cursor: str | None) -> dict:
    """공개 카드 목록. 최신 공개 순, 20개씩. 내 카드와 차단 관계는 뺀다.
       role_filter 는 내 가장 최근 경험의 역할 기준 (명세). 그 역할을 모르면 same 은 빈 목록, different 는 전부."""
    genre = (genre or "").strip() or None
    role_filter = (role_filter or "").strip() or None
    if genre is not None and len(genre) > CARDS_GENRE_MAX:
        raise AppError("VALIDATION_FAILED", "genre 가 너무 김", {"field": "genre"})
    if role_filter is not None and role_filter not in ROLE_FILTERS:
        raise AppError("VALIDATION_FAILED", "role_filter 는 same / different", {"field": "role_filter"})
    after = decode_cursor(cursor) if cursor else None

    where = ["p.user_id <> $2", f"not {BLOCKED_SQL}", "p.published_at is not null",
             "coalesce(p.published_snapshot->>'activity_name', '') <> ''"]
    args: list = [CARDS_PAGE_SIZE + 1, viewer]
    if genre is not None:
        args.append(genre)
        where.append(f"p.published_snapshot->>'genre' = ${len(args)}")
    if role_filter is not None:
        # TODO(기획): '내 최근 경험'을 가장 최근에 만든 기록으로 읽었다. '같은 역할'은 글자 일치 (related 와 같은 미결)
        mine = _norm(await conn.fetchval(
            "select role from experience where user_id = $1 order by created_at desc limit 1", viewer))
        if not mine:
            if role_filter == "same":
                return {"items": [], "next_cursor": None}
        else:
            args.append(mine)
            where.append(f"{_ROLE_SQL} {'=' if role_filter == 'same' else '<>'} ${len(args)}")
    if after is not None:
        args += [after[0], after[1]]
        where.append(f"(p.published_at, p.experience_id) < (${len(args) - 1}::timestamptz, ${len(args)}::uuid)")

    qa_count = qa_count_sql() if await has_qa_table(conn) else "0"
    rows = await conn.fetch(
        "select p.experience_id, p.user_id, p.published_snapshot, p.published_at, p.accept_questions, p.blur_counts, "
        f"  {qa_count} as qa_count "
        f"from experience_public p where {' and '.join(where)} "
        "order by p.published_at desc, p.experience_id desc limit $1", *args)
    page = rows[:CARDS_PAGE_SIZE]
    items = [c for c in (to_public_card(r, viewer) for r in page) if c is not None]
    more = len(rows) > CARDS_PAGE_SIZE
    return {"items": items,
            "next_cursor": encode_cursor(page[-1]["published_at"], page[-1]["experience_id"]) if more else None}


# ---------- GET /cards/{id} ----------

async def _visible_row(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID):
    """보이는 카드의 뷰 행. 없음·비공개·차단 관계는 전부 같은 404 (차단 티가 안 나게, 명세 0번)."""
    row = (await fetch_public_rows(conn, [experience_id], viewer)).get(experience_id)
    if row is None or row["blocked"] or snapshot_of(row) is None:
        raise AppError("NOT_FOUND", "카드 없음")
    return row


def _detail(snap: dict) -> dict:
    """카드 상세에만 나가는 칸. 전부 공개 스냅샷(가려진 값)에서. flow_summary 는 스냅샷에 없어 늘 null (소윤 흐름 요약이 생기면)."""
    return {
        "situation_chips": list(snap.get("situation_chips") or []),
        "situation_notes": snap.get("situation_notes"),
        "emotion_chips": list(snap.get("emotion_chips") or []),
        "conditions": snap.get("conditions") or {},
        "did_notes": snap.get("did_notes") or {},
        "flow_summary": snap.get("flow_summary"),
        "status": snap.get("status"),
        "type": snap.get("type"),
        "period_start": snap.get("period_start"),
        "period_end": snap.get("period_end"),
        "place": snap.get("place"),
    }


async def _qa_list(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID, owner: uuid.UUID) -> list[dict]:
    """카드에 달린 Q&A. 모양·정렬·차단은 소윤 qa/service.list_for_card (12/27). asker_id 는 안 내려주고 is_mine 만."""
    if not await has_qa_table(conn):
        return []
    return await qa_service.list_for_card(conn, viewer, experience_id, owner)


async def card_detail(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID) -> dict:
    """카드 + 상세 + Q&A + 내 반응. 내 카드도 볼 수 있다 (card.is_mine = true → 앱이 '내 카드예요', EXP-02-⑦)."""
    row = await _visible_row(conn, viewer, experience_id)
    my = await conn.fetchrow("select chip, note, helped_at, reason_chip, reason_text from reaction "
                             "where experience_id = $1 and user_id = $2", experience_id, viewer)
    card, detail = to_public_card(row, viewer), _detail(snapshot_of(row))
    if card.get("period_hidden"):      # 카드에서 흐린 기간이 상세로 새지 않게 (소윤 흐리기, publish/label.py)
        detail["period_start"] = detail["period_end"] = None
    return {"card": card, "detail": detail,
            "qa": await _qa_list(conn, viewer, experience_id, row["user_id"]),
            "my_reaction": my["chip"] if my else None, "my_reaction_note": my["note"] if my else None,
            "my_help_reason": _reason(my), "helped_at": my["helped_at"] if my else None,
            # 작성자에게는 긍정 반응만, 개수로만 보인다 (EXP-02-⑥ 12/10). 누가 남겼는지·한 줄·다른 칩은 안 보인다.
            # TODO(기획): 어디에 어떻게 보일지 미정이라 개수만 준다. 차단 관계인 사람의 반응은 세지 않는다
            "helpful_reactions": await conn.fetchval(
                "select count(*) from reaction r where r.experience_id = $1 and r.chip = $2 and not exists ("
                " select 1 from block b where (b.user_id = $3 and b.blocked_id = r.user_id) or (b.user_id = r.user_id and b.blocked_id = $3))",
                experience_id, REACTION_HELPFUL, viewer) if row["user_id"] == viewer else None}


# ---------- POST /reactions ----------

async def react(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID, chip: str, note: str | None) -> dict:
    """반응 남기기. 같은 카드에 다시 보내면 교체. 작성자에게 알리지 않는다."""
    if chip not in REACTION_CHIPS:
        raise AppError("VALIDATION_FAILED", "chip 은 " + " / ".join(REACTION_CHIPS), {"field": "chip"})
    note = (note or "").strip() or None
    if note is not None and len(note) > REACTION_NOTE_MAX:
        raise AppError("VALIDATION_FAILED", f"note 는 {REACTION_NOTE_MAX}자까지", {"field": "note", "max": REACTION_NOTE_MAX})
    row = await _visible_row(conn, viewer, experience_id)
    if row["user_id"] == viewer:
        # TODO(기획): 내 카드에 반응할 수 있는지 명세에 없다. 추천에만 쓰는 값이라 막았다
        raise AppError("VALIDATION_FAILED", "내 카드에는 반응을 남길 수 없음", {"field": "experience_id"})
    helpful = chip == REACTION_HELPFUL
    async with conn.transaction():
        # '도움이 됐어요'면 담긴다 (처음 담은 시각과 이유는 그대로). 다른 칩으로 바꾸면 담기와 이유가 같이 없어진다 (POL-36)
        await conn.execute(
            "insert into reaction (experience_id, user_id, chip, note, helped_at) values ($1, $2, $3, $4, case when $5 then now() end) "
            "on conflict (experience_id, user_id) do update set chip = excluded.chip, note = excluded.note, updated_at = now(), "
            "  helped_at = case when $5 then coalesce(reaction.helped_at, now()) end, "
            "  reason_chip = case when $5 then reaction.reason_chip end, reason_text = case when $5 then reaction.reason_text end, "
            "  reason_at = case when $5 then reaction.reason_at end",
            experience_id, viewer, chip, note, helpful)
        await notify.sync_saved(conn, row["user_id"])
    return {"experience_id": str(experience_id), "chip": chip, "note": note}


# ---------- 도움이 됐어요 = 담기 (POL-36) ----------

def _reason(r) -> dict | None:
    return {"chip": r["reason_chip"], "text": r["reason_text"]} if r and r["reason_chip"] else None


def _help_out(experience_id: uuid.UUID, r) -> dict:
    return {"experience_id": str(experience_id), "helped": bool(r and r["helped_at"]),
            "helped_at": r["helped_at"] if r else None, "reason": _reason(r)}


async def _others_card(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID):
    row = await _visible_row(conn, viewer, experience_id)
    if row["user_id"] == viewer:      # 내가 누른 것이 '닿은 곳' 숫자에 섞이지 않게 (J-24)
        raise AppError("VALIDATION_FAILED", "내 카드에는 남길 수 없음", {"field": "experience_id"})
    return row


async def help_card(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID) -> dict:
    """도움이 됐어요 + 담기. 다시 보내도 처음 담은 시각과 이유는 그대로."""
    row = await _others_card(conn, viewer, experience_id)
    async with conn.transaction():
        r = await conn.fetchrow(
            "insert into reaction (experience_id, user_id, chip, helped_at) values ($1, $2, $3, now()) "
            "on conflict (experience_id, user_id) do update set chip = excluded.chip, updated_at = now(), "
            "  helped_at = coalesce(reaction.helped_at, excluded.helped_at), "
            "  note = case when reaction.chip = excluded.chip then reaction.note end "
            "returning helped_at, reason_chip, reason_text", experience_id, viewer, REACTION_HELPFUL)
        await notify.sync_saved(conn, row["user_id"])
    return _help_out(experience_id, r)


async def unhelp_card(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID) -> dict:
    """취소. 반응, 담기, 이유가 한 줄이라 같이 없어진다. 카드가 비공개로 내려간 뒤에도 취소할 수 있게 카드가 보이는지는 안 본다."""
    async with conn.transaction():
        owner = await conn.fetchval(
            "delete from reaction r using experience e where r.experience_id = $1 and r.user_id = $2 and r.chip = $3 "
            "and e.id = r.experience_id returning e.user_id", experience_id, viewer, REACTION_HELPFUL)
        if owner is not None:
            await notify.sync_saved(conn, owner)
    return _help_out(experience_id, None)


async def help_reason(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID, chip: str, text: str | None) -> dict:
    """도움이 된 이유. 먼저 '도움이 됐어요'가 있어야 하고 한 번만 (QA-03a). 칩과 글 규칙은 답변 👍 이유와 같다 (POL-14)."""
    await _others_card(conn, viewer, experience_id)
    if chip not in HELPFUL_CHIPS:
        raise AppError("VALIDATION_FAILED", "chip 은 " + " / ".join(HELPFUL_CHIPS), {"field": "chip"})
    note = (text or "").strip() or None
    if chip == HELPFUL_OTHER:
        if note is None or len(note) > HELPFUL_TEXT_MAX:
            raise AppError("VALIDATION_FAILED", f"기타는 1~{HELPFUL_TEXT_MAX}자", {"field": "text", "min": 1, "max": HELPFUL_TEXT_MAX})
    else:
        note = None
    async with conn.transaction():
        cur = await conn.fetchrow("select helped_at, reason_chip from reaction where experience_id = $1 and user_id = $2 for update",
                                  experience_id, viewer)
        if cur is None or cur["helped_at"] is None:
            raise AppError("VALIDATION_FAILED", "먼저 '도움이 됐어요'를 눌러야 함", {"field": "help"})
        if cur["reason_chip"] is not None:
            raise AppError("HELPFUL_ALREADY_SENT", "이 카드에 이미 남김")
        r = await conn.fetchrow(
            "update reaction set reason_chip = $3, reason_text = $4, reason_at = now() where experience_id = $1 and user_id = $2 "
            "returning helped_at, reason_chip, reason_text", experience_id, viewer, chip, note)
    return _help_out(experience_id, r)


async def helped_list(conn: asyncpg.Connection, viewer: uuid.UUID, cursor: str | None) -> dict:
    """내가 담은 카드 (도움이 된 경험, ARC-03). 최근에 누른 순. 비공개로 내려간 카드와 차단 관계는 뺀다."""
    after = decode_cursor(cursor) if cursor else None
    args: list = [CARDS_PAGE_SIZE + 1, viewer]
    more_where = ""
    if after is not None:
        args += [after[0], after[1]]
        more_where = " and (r.helped_at, r.experience_id) < ($3::timestamptz, $4::uuid)"
    qa_count = qa_count_sql() if await has_qa_table(conn) else "0"
    rows = await conn.fetch(
        "select p.experience_id, p.user_id, p.published_snapshot, p.published_at, p.accept_questions, p.blur_counts, "
        f"  {qa_count} as qa_count, r.helped_at, r.reason_chip, r.reason_text "
        "from reaction r join experience_public p on p.experience_id = r.experience_id "
        f"where r.user_id = $2 and r.helped_at is not null and p.published_at is not null and not {BLOCKED_SQL}{more_where} "
        "order by r.helped_at desc, r.experience_id desc limit $1", *args)
    page = rows[:CARDS_PAGE_SIZE]
    items = [{"card": c, "helped_at": r["helped_at"], "reason": _reason(r)}
             for r, c in ((r, to_public_card(r, viewer)) for r in page) if c is not None]
    more = len(rows) > CARDS_PAGE_SIZE
    return {"items": items, "next_cursor": encode_cursor(page[-1]["helped_at"], page[-1]["experience_id"]) if more else None}


# ---------- GET /reach (내 경험이 닿은 곳, VAL-01) ----------

# $1 = 나. 남긴 사람과 내가 차단 관계인지
_REACTOR_BLOCKED = ("exists (select 1 from block b where (b.user_id = $1 and b.blocked_id = r.user_id) "
                    "or (b.user_id = r.user_id and b.blocked_id = $1))")


async def reach(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID | None, cursor: str | None) -> dict:
    """내 카드가 받은 '도움이 됐어요'(= 담긴 횟수)와 이유, 받은 질문 수. 전체 또는 카드 하나.
       누가 남겼는지는 내려주지 않는다. 화면에 보여주는 값이고 LLM 입력에는 넣지 않는다 (POL-07).
       지금 공개 중이 아닌 내 카드의 것도 센다 (내 기록이라 원본 experience 를 읽는다)."""
    if experience_id is not None:
        if await conn.fetchval("select user_id from experience where id = $1", experience_id) != viewer:
            raise AppError("NOT_FOUND", "카드 없음")     # 남의 카드도 없는 카드와 같게
    after = decode_cursor(cursor) if cursor else None
    base = (f"from reaction r join experience e on e.id = r.experience_id "
            f"where e.user_id = $1 and ($2::uuid is null or e.id = $2) and r.helped_at is not null and not {_REACTOR_BLOCKED}")
    helped = await conn.fetchval(f"select count(*) {base}", viewer, experience_id)
    by_chip = await conn.fetch(f"select r.reason_chip as chip, count(*) as n {base} and r.reason_chip is not null "
                               "group by r.reason_chip order by n desc, r.reason_chip", viewer, experience_id)
    frequent = ([x["chip"] for x in by_chip if x["chip"] != HELPFUL_OTHER][:REACH_FREQUENT_MAX]
                if sum(x["n"] for x in by_chip) >= REACH_FREQUENT_MIN else [])
    args: list = [viewer, experience_id, CARDS_PAGE_SIZE + 1]
    more_where = ""
    if after is not None:
        args += [after[0], after[1]]
        more_where = " and (r.reason_at, r.id) < ($4::timestamptz, $5::uuid)"
    rows = await conn.fetch(
        f"select r.id, r.experience_id, e.activity_name, r.reason_chip, r.reason_text, r.reason_at {base} "
        f"and r.reason_chip is not null{more_where} order by r.reason_at desc, r.id desc limit $3", *args)
    page = rows[:CARDS_PAGE_SIZE]
    questions = 0
    if await has_qa_table(conn):
        questions = await conn.fetchval(
            "select count(*) from qa r join experience e on e.id = r.experience_id "
            "where e.user_id = $1 and ($2::uuid is null or e.id = $2) and not exists ("
            " select 1 from block b where (b.user_id = $1 and b.blocked_id = r.asker_id) or (b.user_id = r.asker_id and b.blocked_id = $1))",
            viewer, experience_id)
    return {"helped_count": helped, "question_count": questions, "frequent": frequent,
            "reasons": [{"id": str(r["id"]), "experience_id": str(r["experience_id"]), "activity_name": r["activity_name"],
                         "chip": r["reason_chip"], "text": r["reason_text"], "created_at": r["reason_at"]} for r in page],
            "next_cursor": encode_cursor(page[-1]["reason_at"], page[-1]["id"]) if len(rows) > CARDS_PAGE_SIZE else None}
