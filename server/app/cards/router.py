"""GET /cards · GET /cards/{id} · POST /reactions · 도움이 됐어요 = 담기 (/cards/{id}/help, /cards/helped, /reach) (API 명세 2부 탐색·카드)."""
from __future__ import annotations
import uuid
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .. import db
from .. import responses as R
from ..auth import current_user_id
from . import service

router = APIRouter(tags=["cards"])


class ReactionIn(BaseModel):
    experience_id: uuid.UUID
    chip: str
    note: str | None = None


@router.get("/cards", responses={200: {"model": R.CardList}})
async def cards(genre: str | None = None, role_filter: str | None = None, cursor: str | None = None,
                user_id: uuid.UUID = Depends(current_user_id)):
    """공개 카드 목록. 최신 공개 순 20개씩. next_cursor 가 null 이면 끝."""
    async with db.pool().acquire() as conn:
        return await service.list_cards(conn, user_id, genre=genre, role_filter=role_filter, cursor=cursor)


class HelpReasonIn(BaseModel):
    chip: str
    text: str | None = None


@router.get("/cards/helped", responses={200: {"model": R.HelpedList}})   # /cards/{id} 보다 먼저 맞게 앞에 둔다
async def helped(cursor: str | None = None, user_id: uuid.UUID = Depends(current_user_id)):
    """내가 '도움이 됐어요'로 담은 카드. 최근에 누른 순 20개씩."""
    async with db.pool().acquire() as conn:
        return await service.helped_list(conn, user_id, cursor)


@router.get("/reach", responses={200: {"model": R.ReachOut}})
async def reach(experience_id: uuid.UUID | None = None, cursor: str | None = None,
                user_id: uuid.UUID = Depends(current_user_id)):
    """내 경험이 닿은 곳. experience_id 가 없으면 내 카드 전체. 남의 카드는 404."""
    async with db.pool().acquire() as conn:
        return await service.reach(conn, user_id, experience_id, cursor)


@router.put("/cards/{experience_id}/help", responses={200: {"model": R.HelpOut}})
async def help_card(experience_id: uuid.UUID, user_id: uuid.UUID = Depends(current_user_id)):
    """도움이 됐어요 + 담기. 다시 보내도 처음 담은 시각과 이유는 그대로."""
    async with db.pool().acquire() as conn:
        return await service.help_card(conn, user_id, experience_id)


@router.delete("/cards/{experience_id}/help", responses={200: {"model": R.HelpOut}})
async def unhelp_card(experience_id: uuid.UUID, user_id: uuid.UUID = Depends(current_user_id)):
    """취소. 반응, 담기, 이유를 같이 지운다."""
    async with db.pool().acquire() as conn:
        return await service.unhelp_card(conn, user_id, experience_id)


@router.post("/cards/{experience_id}/help/reason", responses={200: {"model": R.HelpOut}})
async def help_reason(experience_id: uuid.UUID, body: HelpReasonIn, user_id: uuid.UUID = Depends(current_user_id)):
    """도움이 된 이유. 한 번만 (두 번째는 409 HELPFUL_ALREADY_SENT)."""
    async with db.pool().acquire() as conn:
        return await service.help_reason(conn, user_id, experience_id, body.chip, body.text)


@router.get("/cards/{experience_id}", responses={200: {"model": R.CardDetail}})
async def card(experience_id: uuid.UUID, user_id: uuid.UUID = Depends(current_user_id)):
    """카드 상세. 없음·비공개·차단은 404 NOT_FOUND."""
    async with db.pool().acquire() as conn:
        return await service.card_detail(conn, user_id, experience_id)


@router.post("/reactions", responses={200: {"model": R.ReactionOut}})
async def reactions(body: ReactionIn, user_id: uuid.UUID = Depends(current_user_id)):
    """반응 남기기. 같은 카드에 다시 보내면 교체."""
    async with db.pool().acquire() as conn:
        return await service.react(conn, user_id, body.experience_id, body.chip, body.note)
