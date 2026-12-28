"""카드 Q&A (소윤, 기능명세서 12/22 POL-12·QA-01~04, 피그마 "⑥ Q&A·작성자 답변 12/17"). DB 는 db/008_soyun_qa.sql
   - 질문자는 익명. asker_id 는 어디에도 안 내려주고 is_mine·익명 닉네임만 (CLAUDE.md 7장)
   - 차단 관계(어느 쪽이든)인 카드·질문은 없는 것처럼 404 / 목록에서 뺌 (POL-16, 명세 0번)
   - 알림은 DB 트리거가 만든다 (새 질문·첫 답변). 답을 고치면 다시 안 알림 (QA-04b)
   - 목록은 카드 상세 GET /cards/{id} 의 qa[] 로 나간다 (재현 cards/service._qa_list 가 list_for_card 를 부름, 12/27)
   - Q&A 내용은 LLM 에 넣지 않는다 (POL-07)"""
from __future__ import annotations

import hashlib
import json
import uuid

import asyncpg

from .. import pii
from ..cards.public import fetch_public_rows, snapshot_of
from ..constants import (HELPFUL_CHIPS, HELPFUL_OTHER, HELPFUL_TEXT_MAX, QA_ANSWER_MAX, QA_ANSWER_MIN, QA_DAILY_MAX,
                         QA_NICK_ADJECTIVES, QA_NICK_ANIMALS, QA_PER_CARD_MAX, QA_QUESTION_MAX, QA_QUESTION_MIN, REPORT_NOTE_MAX,
                         REPORT_OTHER, REPORT_REASONS)
from ..errors import AppError

# $2 = 보는 사람. 질문자와 보는 사람이 차단 관계인지
_ASKER_BLOCKED = ("exists (select 1 from block b where (b.user_id = $2 and b.blocked_id = q.asker_id) "
                  "or (b.user_id = q.asker_id and b.blocked_id = $2))")

# 도움이 된 이유: 카드 주인과 차단 관계인 사람이 남긴 것은 뺀다. 주인에게만 내보낸다 (_item)
_REASONS = ("from helpful_reason h where h.qa_id = q.id and not exists (select 1 from block b "
            "  where (b.user_id = e.user_id and b.blocked_id = h.user_id) or (b.user_id = h.user_id and b.blocked_id = e.user_id))")
_SELECT = ("select q.id, q.experience_id, q.asker_id, q.question, q.answer, q.answered_at, q.answer_edited_at, q.created_at, e.user_id as owner_id, "
           "  (select count(*) from qa_curious c where c.qa_id = q.id) as curious_count, "
           "  exists (select 1 from qa_curious c where c.qa_id = q.id and c.user_id = $2) as i_curious, "
           "  exists (select 1 from helpful_reason h where h.qa_id = q.id and h.user_id = $2) as i_helpful, "
           # 내가 신고해 검토 중인 답변은 나에게 안 보임 (QA-05-③). 복구되면 다시 보임
           "  exists (select 1 from report r where r.qa_id = q.id and r.target = 'answer' and r.status = 'pending' "
           "          and r.reporter_id = $2) as answer_hidden, "
           f"  (select count(*) {_REASONS}) as helpful_count, "
           f"  (select coalesce(json_agg(json_build_object('chip', h.chip, 'text', h.text) order by h.created_at), '[]') {_REASONS}) "
           "    as reasons "
           "from qa q join experience e on e.id = q.experience_id ")


def nickname(asker_id: uuid.UUID) -> str:
    """사람마다 고정된 익명 닉네임 (QA-01-①). 카드가 달라도 같다.
       ponytail: 20×20=400가지라 같은 카드에서 두 사람이 겹칠 수 있다. 겹친다는 얘기가 나오면 목록을 늘린다"""
    h = hashlib.sha256(str(asker_id).encode()).digest()
    return f"{QA_NICK_ADJECTIVES[h[0] % len(QA_NICK_ADJECTIVES)]} {QA_NICK_ANIMALS[h[1] % len(QA_NICK_ANIMALS)]}"


def _item(r, viewer: uuid.UUID) -> dict:
    owner = r["owner_id"] == viewer        # 이유는 카드 주인에게만 (VAL-01). 👍 수는 모두 (피그마 QA-01, 12/27)
    reasons = r["reasons"]
    hidden = r["answer_hidden"]
    return {
        "id": str(r["id"]), "question": r["question"], "answer": None if hidden else r["answer"],
        "answer_hidden": hidden,                                            # true 면 앱이 신고한 답변이라고 표시
        "status": "answered" if r["answer"] is not None else "waiting",     # 14일 접기 없음 (12/22) → no_answer 안 씀
        "created_at": r["created_at"].isoformat(),
        "answered_at": r["answered_at"].isoformat() if r["answered_at"] else None,
        "answer_edited": r["answer_edited_at"] is not None,                 # '수정됨' (QA-04b-①)
        "asker_nickname": nickname(r["asker_id"]), "is_mine": r["asker_id"] == viewer,
        "curious_count": r["curious_count"], "i_curious": r["i_curious"],
        "i_helpful": r["i_helpful"],
        "helpful_count": r["helpful_count"],
        "helpful_reasons": (json.loads(reasons) if isinstance(reasons, str) else reasons) if owner and not hidden else [],
    }


async def list_for_card(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID, owner: uuid.UUID) -> list[dict]:
    """카드에 달린 Q&A. 나도 궁금해요 많은 순 → 최신순 (QA-01-①, 12/17).
       카드 주인이 보면 답변 기다리는 질문 먼저 (QA-04-①). 차단 관계인 질문자의 것은 뺀다."""
    order = ("q.answer is null desc, " if viewer == owner else "") + "curious_count desc, q.created_at desc, q.id"
    # 검토 중인 질문 신고: 내가 했으면 나에게, 카드 주인이 했으면 모두에게 숨김 (QA-05-③ [제안])
    hidden = ("exists (select 1 from report r where r.qa_id = q.id and r.target = 'question' and r.status = 'pending' "
              "        and (r.reporter_id = $2 or r.reporter_id = e.user_id))")
    rows = await conn.fetch(_SELECT + f"where q.experience_id = $1 and not {_ASKER_BLOCKED} and not {hidden} order by {order}",
                            experience_id, viewer)
    return [_item(r, viewer) for r in rows]


async def list_for_activity(conn: asyncpg.Connection, viewer: uuid.UUID, activity_id: uuid.UUID) -> list[dict]:
    """공식 활동 하나의 공개 카드들에 달린 Q&A (활동 페이지 ACT-01, 재현 12/28). 항목은 CardQa + experience_id.
       답변 있는 것 먼저 → 나도 궁금해요 많은 순 → 최신. 숨김은 list_for_card 와 같고, 카드 주인과 차단 관계인 카드도 뺀다."""
    hidden = ("exists (select 1 from report r where r.qa_id = q.id and r.target = 'question' and r.status = 'pending' "
              "        and (r.reporter_id = $2 or r.reporter_id = e.user_id))")
    owner_blocked = ("exists (select 1 from block b where (b.user_id = $2 and b.blocked_id = e.user_id) "
                     "or (b.user_id = e.user_id and b.blocked_id = $2))")
    rows = await conn.fetch(
        _SELECT + "join experience_public p on p.experience_id = q.experience_id "
        "where p.published_snapshot->'official_activity'->>'id' = $1 "
        f"  and not {_ASKER_BLOCKED} and not {owner_blocked} and not {hidden} "
        "order by q.answer is null, curious_count desc, q.created_at desc, q.id", str(activity_id), viewer)
    return [{**_item(r, viewer), "experience_id": str(r["experience_id"])} for r in rows]


async def _one(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID) -> dict:
    return _item(await conn.fetchrow(_SELECT + "where q.id = $1", qa_id, viewer), viewer)


async def _card(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID):
    """보이는 공개 카드의 뷰 행. 없음·비공개·차단 관계는 같은 404 (재현 cards._visible_row 와 같은 기준)."""
    row = (await fetch_public_rows(conn, [experience_id], viewer)).get(experience_id)
    if row is None or row["blocked"] or snapshot_of(row) is None:
        raise AppError("NOT_FOUND", "카드 없음")
    return row


async def _qa(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID):
    """보이는 질문 + 그 카드. 카드가 안 보이거나 질문자와 차단 관계면 404."""
    q = await conn.fetchrow(f"select q.*, {_ASKER_BLOCKED} as blocked from qa q where q.id = $1", qa_id, viewer)
    if q is None or q["blocked"]:
        raise AppError("NOT_FOUND", "질문 없음")
    return q, await _card(conn, viewer, q["experience_id"])


def _text(s: str | None, field: str, lo: int, hi: int) -> str:
    """앞뒤 공백 빼고 글자 수 → 연락처 (POL-13, /pii-check 와 같은 정규식). 앱이 먼저 경고하지만 서버가 다시 본다."""
    t = (s or "").strip()
    if not lo <= len(t) <= hi:
        raise AppError("VALIDATION_FAILED", f"{field} 는 {lo}~{hi}자", {"field": field, "min": lo, "max": hi})
    found = pii.find(t)
    if found:
        raise AppError("VALIDATION_FAILED", "연락처는 공개 질문·답변에 적을 수 없음", {"field": field, "pii": found})
    return t


async def _check_write(conn: asyncpg.Connection, viewer: uuid.UUID) -> None:
    """글쓰기 제한 중이면 새 질문·답변을 막음 (POL-16). 기한이 지났으면 0회부터 다시 (12/22).
       7일이 지난 순간의 '제한 해제' 알림은 1분 작업이 보냄 (notifications.service.lift_expired_restrictions, 12/28)"""
    await conn.execute("update write_restriction set strikes = 0, restricted_until = null, updated_at = now() "
                       "where user_id = $1 and restricted_until <= now()", viewer)
    until = await conn.fetchval("select restricted_until from write_restriction where user_id = $1 and restricted_until > now()",
                                viewer)
    if until is not None:
        raise AppError("WRITE_RESTRICTED", "글쓰기 제한 중", {"until": until.isoformat()})


# ---------- 질문 (질문자) ----------

async def ask(conn: asyncpg.Connection, viewer: uuid.UUID, experience_id: uuid.UUID, question: str) -> dict:
    card = await _card(conn, viewer, experience_id)
    if card["user_id"] == viewer:
        raise AppError("VALIDATION_FAILED", "내 카드에는 질문할 수 없음", {"field": "experience_id"})
    if not card["accept_questions"]:
        raise AppError("FORBIDDEN", "작성자가 질문을 받지 않음")
    text = _text(question, "question", QA_QUESTION_MIN, QA_QUESTION_MAX)
    await _check_write(conn, viewer)
    async with conn.transaction():
        # 같은 사람이 동시에 보내도 한도를 넘지 않게 사람 단위로 줄 세움
        await conn.execute("select pg_advisory_xact_lock(hashtext($1::text))", str(viewer))
        today, on_card = await conn.fetchrow(
            "select count(*) filter (where created_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'), "
            "       count(*) filter (where experience_id = $2) "
            "from qa where asker_id = $1", viewer, experience_id)
        if today >= QA_DAILY_MAX:
            raise AppError("QA_DAILY_LIMIT", "하루 질문 수 초과", {"limit": QA_DAILY_MAX})
        if on_card >= QA_PER_CARD_MAX:
            raise AppError("QA_PER_CARD_LIMIT", "이 카드에 남길 수 있는 질문 수 초과", {"limit": QA_PER_CARD_MAX})
        qa_id = await conn.fetchval("insert into qa (experience_id, asker_id, question) values ($1, $2, $3) returning id",
                                    experience_id, viewer, text)
    return await _one(conn, viewer, qa_id)


async def _mine_unanswered(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID):
    q, _ = await _qa(conn, viewer, qa_id)
    if q["asker_id"] != viewer:
        raise AppError("NOT_FOUND", "질문 없음")
    if q["answer"] is not None:
        raise AppError("FORBIDDEN", "답변이 달린 질문은 고치거나 지울 수 없음")   # QA-01-⑥ (12/22)


async def edit(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID, question: str) -> dict:
    await _mine_unanswered(conn, viewer, qa_id)
    text = _text(question, "question", QA_QUESTION_MIN, QA_QUESTION_MAX)
    # answer is null 을 다시 본다: 확인한 뒤 그 사이에 답이 달렸을 수 있다
    if await conn.fetchval("update qa set question = $3, updated_at = now() "
                           "where id = $1 and asker_id = $2 and answer is null returning id", qa_id, viewer, text) is None:
        raise AppError("FORBIDDEN", "답변이 달린 질문은 고치거나 지울 수 없음")
    return await _one(conn, viewer, qa_id)


async def delete(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID) -> dict:
    await _mine_unanswered(conn, viewer, qa_id)
    if await conn.fetchval("delete from qa where id = $1 and asker_id = $2 and answer is null returning id",
                           qa_id, viewer) is None:
        raise AppError("FORBIDDEN", "답변이 달린 질문은 고치거나 지울 수 없음")
    return {"id": str(qa_id), "deleted": True}


# ---------- 답변 (카드 주인, QA-04a·b·c) ----------

async def _owned(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID):
    q, card = await _qa(conn, viewer, qa_id)
    if card["user_id"] != viewer:
        raise AppError("NOT_FOUND", "질문 없음")
    return q


async def answer(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID, text: str) -> dict:
    """질문 하나에 답변 하나. 이미 있으면 고친 것으로 ('수정됨', 알림 다시 안 감 — 트리거가 첫 답변만 봄)."""
    await _owned(conn, viewer, qa_id)
    t = _text(text, "answer", QA_ANSWER_MIN, QA_ANSWER_MAX)
    await _check_write(conn, viewer)
    # 오른쪽의 answer·answered_at 은 바꾸기 전 값
    await conn.execute("update qa set answer = $2, answered_at = coalesce(answered_at, now()), "
                       "  answer_edited_at = case when answer is null then null else now() end, updated_at = now() "
                       "where id = $1", qa_id, t)
    return await _one(conn, viewer, qa_id)


async def delete_answer(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID) -> dict:
    """질문·나도 궁금해요는 남고 '답변을 기다리고 있어요'로 (QA-04c-①). 다시 답하면 첫 답변처럼 알림이 간다."""
    await _owned(conn, viewer, qa_id)
    async with conn.transaction():
        await conn.execute("delete from helpful_reason where qa_id = $1", qa_id)    # 받은 👍·이유도 같이 (QA-04c-①)
        await conn.execute("update qa set answer = null, answered_at = null, answer_edited_at = null, updated_at = now() "
                           "where id = $1", qa_id)
    return await _one(conn, viewer, qa_id)


# ---------- 나도 궁금해요 (QA-01-⑤) ----------

async def curious(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID, on: bool) -> dict:
    """1인 1회, 여러 번 보내도 결과가 같다. 내 질문·내 카드에는 못 누름 (작성자에게는 숫자만, QA-04-⑤)."""
    q, card = await _qa(conn, viewer, qa_id)
    if q["asker_id"] == viewer or card["user_id"] == viewer:
        raise AppError("VALIDATION_FAILED", "내 질문·내 카드에는 누를 수 없음", {"field": "qa_id"})
    if on:
        await conn.execute("insert into qa_curious (qa_id, user_id) values ($1, $2) on conflict do nothing", qa_id, viewer)
    else:
        await conn.execute("delete from qa_curious where qa_id = $1 and user_id = $2", qa_id, viewer)
    r = await conn.fetchrow("select count(*) as n, bool_or(user_id = $2) as mine from qa_curious where qa_id = $1",
                            qa_id, viewer)
    return {"qa_id": str(qa_id), "curious_count": r["n"], "i_curious": bool(r["mine"])}


# ---------- 도움이 됐어요 👍 + 이유 (QA-01-③·QA-03, POL-14) ----------

async def helpful(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID, chip: str, text: str | None) -> dict:
    """작성자 답변에 남김. 답변마다 1인 1회 (12/27), 취소·숨기기 없음. 카드 주인은 못 남김 (권한표).
       남긴 사람은 익명 — 주인에게도 누가 남겼는지 안 보임."""
    q, card = await _qa(conn, viewer, qa_id)
    if card["user_id"] == viewer:
        raise AppError("VALIDATION_FAILED", "내 답변에는 남길 수 없음", {"field": "qa_id"})
    if q["answer"] is None:
        raise AppError("VALIDATION_FAILED", "답변이 없는 질문", {"field": "qa_id"})
    if chip not in HELPFUL_CHIPS:
        raise AppError("VALIDATION_FAILED", "chip 은 " + " / ".join(HELPFUL_CHIPS), {"field": "chip"})
    note = (text or "").strip() or None
    if chip == HELPFUL_OTHER:
        if note is None or len(note) > HELPFUL_TEXT_MAX:
            raise AppError("VALIDATION_FAILED", f"기타는 1~{HELPFUL_TEXT_MAX}자", {"field": "text", "min": 1, "max": HELPFUL_TEXT_MAX})
    else:
        note = None                         # 다른 항목은 글 없이 (QA-03-②)
    if await conn.fetchval("insert into helpful_reason (qa_id, user_id, chip, text) values ($1, $2, $3, $4) "
                           "on conflict (qa_id, user_id) do nothing returning id", qa_id, viewer, chip, note) is None:
        raise AppError("HELPFUL_ALREADY_SENT", "이 답변에 이미 남김")
    return {"qa_id": str(qa_id), "i_helpful": True}


# ---------- 신고·차단 (QA-05, POL-16). 검토는 운영자가 SQL 함수로 (db/010) ----------

async def report(conn: asyncpg.Connection, viewer: uuid.UUID, qa_id: uuid.UUID, target: str, reason: str,
                 note: str | None, block: bool) -> dict:
    """질문·작성자 답변 신고. 바로 내 화면에서 숨김. 같은 글을 다시 신고해도 그대로. 쓴 사람에게는 알리지 않음."""
    q, card = await _qa(conn, viewer, qa_id)
    if target == "question":
        if q["asker_id"] == viewer:
            raise AppError("VALIDATION_FAILED", "내 질문은 신고 대신 수정·삭제", {"field": "qa_id"})
        writer, content = q["asker_id"], q["question"]
    else:
        if q["answer"] is None:
            raise AppError("VALIDATION_FAILED", "답변이 없는 질문", {"field": "qa_id"})
        if card["user_id"] == viewer:
            raise AppError("VALIDATION_FAILED", "내 답변은 신고 대신 수정·삭제", {"field": "qa_id"})
        writer, content = card["user_id"], q["answer"]
    if reason not in REPORT_REASONS:
        raise AppError("VALIDATION_FAILED", "reason 은 " + " / ".join(REPORT_REASONS), {"field": "reason"})
    note = (note or "").strip() or None
    if reason == REPORT_OTHER:
        if note is None or len(note) > REPORT_NOTE_MAX:
            raise AppError("VALIDATION_FAILED", f"기타는 1~{REPORT_NOTE_MAX}자", {"field": "note", "min": 1, "max": REPORT_NOTE_MAX})
    else:
        note = None
    async with conn.transaction():
        rid = await conn.fetchval(
            "insert into report (reporter_id, qa_id, target, writer_id, content, reason, note) values ($1, $2, $3, $4, $5, $6, $7) "
            "on conflict (reporter_id, qa_id, target) do nothing returning id", viewer, qa_id, target, writer, content, reason, note)
        if rid is not None:
            # dict 그대로 — 연결의 jsonb 코덱이 바꿔 준다 (db.py). json.dumps 하면 글자로 두 번 감싸져 저장됨 (재현 리뷰 12/27)
            await conn.execute("select notification_add($1, 'report_received', $2)", viewer, {"report_id": str(rid)})
        if block:      # 서로 안 보이고 내 카드에 질문 못 함 (QA-05-②)
            await conn.execute("insert into block (user_id, blocked_id) values ($1, $2) on conflict do nothing", viewer, writer)
    return {"qa_id": str(qa_id), "target": target, "blocked": block}


async def deleted_report(conn: asyncpg.Connection, viewer: uuid.UUID, report_id: uuid.UUID) -> dict:
    """글 삭제 안내 (QA-05a). 내 글이 삭제된 신고만. 누가 신고했는지는 안 줌."""
    r = await conn.fetchrow("select target, content, resolved_reason from report "
                            "where id = $1 and writer_id = $2 and status = 'deleted'", report_id, viewer)
    if r is None:
        raise AppError("NOT_FOUND", "신고 없음")
    w = await conn.fetchrow("select strikes, restricted_until from write_restriction where user_id = $1", viewer)
    until = w["restricted_until"] if w else None
    return {"report_id": str(report_id), "target": r["target"], "content": r["content"], "reason": r["resolved_reason"],
            "strikes": w["strikes"] if w else 0, "restricted_until": until.isoformat() if until else None}
