"""공개 (소윤, PUB-01). 미리보기 → 확정 두 번 (CLAUDE.md 8장, API 명세 2부 "공개").
   - 미리보기는 계산만 하고 DB 에 아무것도 안 쓴다. preview_hash 로 확정 때 결과가 같은지 본다
   - 확정은 같은 계산을 다시 하고, 다르면 PUBLISH_PREVIEW_STALE + 새 미리보기
   - 확정·내리기는 visibility/published_at 이 바뀌어 DB 웹훅이 재현 임베딩을 부른다 (db/000_soyun_record.sql)
   가림 제안: 기수(늘), 글 속 학교 이름(→ "서울 소재 대학"). 직책·기간·학교명(운영기관) 흐리기는 볼 때마다 (label.py)"""
from __future__ import annotations

import hashlib
import json
import uuid
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .. import db, pii
from .. import responses as R
from ..auth import current_user_id
from ..cards.public import to_public_card
from ..errors import AppError
from .schools import replace_schools
from .snapshot import make_snapshot

router = APIRouter(tags=["publish"])

TEXT_FIELDS = ("activity_name", "role", "place", "one_liner")   # 학교 이름·연락처를 찾는 칸
NOTE_FIELDS = ("did_notes", "situation_notes")                  # 연락처만 찾음 (가림 대상 아님)
CHIP_FIELDS = ("custom_chips", "situation_chips")               # 직접 입력 칩 글자도 연락처만 찾음 (01/02 B-26)


class PreviewReq(BaseModel):
    experience_id: uuid.UUID
    visibility: Literal["anonymous", "profile"] = "anonymous"


class ConfirmReq(PreviewReq):
    mask_decisions: dict[str, Literal["accept", "keep"]] = {}
    accept_questions: bool = True
    preview_hash: str


class ExpReq(BaseModel):
    experience_id: uuid.UUID


class SettingsReq(ExpReq):
    accept_questions: bool


async def _load(conn, me: uuid.UUID, eid: uuid.UUID, lock: bool = False) -> tuple[dict, dict | None, dict | None]:
    """내 경험 + 공식 활동 + 운영기관. 남의 것·없는 것은 NOT_FOUND (있는지 티 안 나게)."""
    row = await conn.fetchrow("select * from experience where id = $1 and user_id = $2" + (" for update" if lock else ""), eid, me)
    if row is None:
        raise AppError("NOT_FOUND", "경험 없음")
    exp = dict(row)
    official = org = None
    if exp["official_activity_id"]:
        r = await conn.fetchrow("select id, name, status from official_activity where id = $1", exp["official_activity_id"])
        official = dict(r) if r else None
    if official and exp.get("official_org_id"):
        r = await conn.fetchrow("select id, name from official_activity_org where id = $1", exp["official_org_id"])
        org = dict(r) if r else None
    return exp, official, org


def suggestions(exp: dict, official: dict | None) -> list[dict]:
    out = []
    if exp.get("official_period") is not None:     # 11/20 (a)안: 기수는 늘 가릴지 묻는다
        out.append({"field": "official_period", "original": f"{exp['official_period']}기", "suggested": None, "reason": "기수"})
    for f in TEXT_FIELDS:
        if f == "activity_name" and official:      # 공식 이름으로 나가서 자유 입력 활동명은 안 보임
            continue
        new = replace_schools(exp.get(f))
        if new is not None:
            out.append({"field": f, "original": exp[f], "suggested": new, "reason": "학교 이름"})
    return out


def pii_warnings(exp: dict, official: dict | None) -> list[dict]:
    out = []
    for f in TEXT_FIELDS:
        if f == "activity_name" and official:
            continue
        out += [{"field": f, "pattern": x["type"]} for x in pii.find(exp.get(f))]
    for f in NOTE_FIELDS:
        for chip, note in (exp.get(f) or {}).items():
            out += [{"field": f, "chip": chip, "pattern": x["type"]} for x in pii.find(note)]
    for f in CHIP_FIELDS:
        for chip in exp.get(f) or []:
            out += [{"field": f, "chip": chip, "pattern": x["type"]} for x in pii.find(chip)]
    return out


async def _counts(conn, snap: dict, already_public: bool) -> dict:
    """흐리기 숫자. 아직 공개 전이면 이 기록이 더해진 숫자로 (공개하면 이렇게 보인다)."""
    c = dict(await conn.fetchval("select public_blur_counts($1::jsonb)", snap) or {})
    if not already_public:
        for k in ("role_count", "org_count", "year_count"):
            if k == "role_count" or snap.get("official_org"):
                c[k] = c.get(k, 0) + 1
    return c


async def _preview(conn, me: uuid.UUID, exp: dict, official, org, visibility: str, replaced: dict | None = None) -> dict:
    sugg = suggestions(exp, official)
    if replaced is None:                           # 미리보기 카드는 제안을 다 받아들인 모습
        replaced = {s["field"]: s["suggested"] for s in sugg}
    snap, _ = make_snapshot(exp, official, replaced, org)
    counts = await _counts(conn, snap, exp["visibility"] != "private" and exp["published_snapshot"] is not None)
    card = to_public_card({"experience_id": exp["id"], "user_id": me, "published_snapshot": snap, "published_at": None,
                           "accept_questions": True, "qa_count": 0, "blur_counts": counts}, me)
    warnings = pii_warnings(exp, official)
    stable = {k: v for k, v in card.items() if k not in ("published_at", "accept_questions", "qa_count")}
    h = hashlib.sha256(json.dumps({"u": exp["updated_at"].isoformat(), "v": visibility, "s": sugg, "w": warnings,
                                   "c": stable}, sort_keys=True, ensure_ascii=False, default=str).encode()).hexdigest()[:32]
    return {"preview": card, "mask_suggestions": sugg, "pii_warnings": warnings, "preview_hash": h}


async def _check_visibility(conn, me: uuid.UUID, visibility: str):
    if visibility == "profile":                    # 학교 인증이 나중이라 베타에선 늘 여기서 막힘 (CLAUDE.md 4장)
        if not await conn.fetchval("select school_verified from profile where user_id = $1", me):
            raise AppError("PROFILE_VERIFICATION_REQUIRED", "학교 인증 필요")


@router.post("/publish/preview", responses={200: {"model": R.PublishPreview}})
async def preview(body: PreviewReq, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        await _check_visibility(conn, me, body.visibility)
        exp, official, org = await _load(conn, me, body.experience_id)
        return await _preview(conn, me, exp, official, org, body.visibility)


@router.post("/publish/confirm", responses={200: {"model": R.PublishConfirm}})
async def confirm(body: ConfirmReq, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        await _check_visibility(conn, me, body.visibility)
        async with conn.transaction():
            exp, official, org = await _load(conn, me, body.experience_id, lock=True)
            again = await _preview(conn, me, exp, official, org, body.visibility)
            if again["preview_hash"] != body.preview_hash:
                raise AppError("PUBLISH_PREVIEW_STALE", "미리보기 뒤에 바뀜", again)
            # 답을 안 보낸 제안은 받아들인 것으로 (가리는 쪽이 안전)
            replaced = {s["field"]: s["suggested"] for s in again["mask_suggestions"]
                        if body.mask_decisions.get(s["field"], "accept") == "accept"}
            snap, masked = make_snapshot(exp, official, replaced, org)
            row = await conn.fetchrow(
                "update experience set visibility = $3, published_snapshot = $4::jsonb, masked = $5::jsonb, "
                "  published_at = now(), accept_questions = $6 "
                "where id = $1 and user_id = $2 returning visibility, published_at, accept_questions",
                exp["id"], me, body.visibility, snap, masked, body.accept_questions)
    return {"experience_id": str(exp["id"]), "visibility": row["visibility"],
            "published_at": row["published_at"].isoformat(), "accept_questions": row["accept_questions"], "masked": masked}


@router.post("/publish/unpublish", responses={200: {"model": R.Unpublish}})
async def unpublish(body: ExpReq, me: uuid.UUID = Depends(current_user_id)):
    """바로 private. 스냅샷은 남겨 둠 (뷰가 private 을 안 보여 줘서 카드·Q&A 다 안 보임). TODO(기획): Q&A 보존 여부."""
    async with db.pool().acquire() as conn:
        row = await conn.fetchrow("update experience set visibility = 'private' where id = $1 and user_id = $2 returning id",
                                  body.experience_id, me)
    if row is None:
        raise AppError("NOT_FOUND", "경험 없음")
    return {"experience_id": str(body.experience_id), "visibility": "private"}


@router.post("/publish/settings", responses={200: {"model": R.PublishSettings}})
async def settings_(body: SettingsReq, me: uuid.UUID = Depends(current_user_id)):
    """공개된 카드만. 질문 받기를 끄면 새 질문만 막고 기존 Q&A 는 그대로 (POL-12)."""
    async with db.pool().acquire() as conn:
        row = await conn.fetchrow("update experience set accept_questions = $3 "
                                  "where id = $1 and user_id = $2 and visibility <> 'private' returning accept_questions",
                                  body.experience_id, me, body.accept_questions)
    if row is None:
        raise AppError("NOT_FOUND", "공개된 경험 없음")
    return {"experience_id": str(body.experience_id), "accept_questions": row["accept_questions"]}


@router.get("/publish/status/{experience_id}", responses={200: {"model": R.PublishStatus}})
async def status(experience_id: uuid.UUID, me: uuid.UUID = Depends(current_user_id)):
    """보관소가 "다시 공개할까요?"를 띄울지. 지금 원본으로 스냅샷을 다시 만들어(가린 칸은 공개본 값 그대로) 공개본과 비교."""
    async with db.pool().acquire() as conn:
        exp, official, org = await _load(conn, me, experience_id)
    snap = exp["published_snapshot"]
    changed = False
    if exp["visibility"] != "private" and isinstance(snap, dict):
        kept = {f: snap.get(f) for f in (exp["masked"] or []) if f in snap}
        now, _ = make_snapshot(exp, official, kept, org)
        skip = {"snapshot_version"}
        changed = {k: v for k, v in now.items() if k not in skip} != {k: v for k, v in snap.items() if k not in skip}
    return {"experience_id": str(experience_id), "visibility": exp["visibility"],
            "published_at": exp["published_at"].isoformat() if exp["published_at"] else None,
            "accept_questions": exp["accept_questions"], "changed_since_publish": changed}
