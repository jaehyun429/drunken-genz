"""GET /activities/by-genre, GET /activities/{id}/page, PUT·DELETE /activities/{id}/save, GET /activities/saved (API 명세 2부, 재현). 활동 검색은 소윤 activities.py."""
from __future__ import annotations
import uuid
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .. import db
from .. import responses as R
from ..auth import current_user_id
from . import service

router = APIRouter(tags=["activity_page"])


class SaveIn(BaseModel):
    notify: bool = False      # ACT-01a '새 경험이 생기면 알려드릴까요?' 좋아요면 true


@router.get("/activities/saved", responses={200: {"model": R.SavedActivitiesOut}})
async def saved(me: uuid.UUID = Depends(current_user_id)):
    """내가 담은 활동 (보관소 '담은 활동')."""
    async with db.pool().acquire() as conn:
        return await service.saved_list(conn, me)


@router.get("/activities/by-genre", responses={200: {"model": R.ActivityListOut}})
async def by_genre(genre: str, me: uuid.UUID = Depends(current_user_id)):
    """분야로 둘러보기 (EXP-03-⑥): 그 분야의 공식 활동. 공개 경험이 많은 순."""
    async with db.pool().acquire() as conn:
        return {"items": await service.by_genre(conn, genre)}


@router.get("/activities/{activity_id}/page", responses={200: {"model": R.ActivityPageOut}})
async def page(activity_id: uuid.UUID, group: str | None = None, cursor: str | None = None,
               me: uuid.UUID = Depends(current_user_id)):
    """활동 페이지 (ACT-01). group 없으면 후기·Q&A 2개씩, reviews / qa 면 그 묶음만 20개씩."""
    async with db.pool().acquire() as conn:
        return await service.page(conn, me, activity_id, group, cursor)


@router.put("/activities/{activity_id}/save", responses={200: {"model": R.ActivitySaveOut}})
async def save(activity_id: uuid.UUID, body: SaveIn | None = None, me: uuid.UUID = Depends(current_user_id)):
    """활동 담기 (POL-28). 다시 보내면 notify 만 바뀐다."""
    async with db.pool().acquire() as conn:
        return await service.save(conn, me, activity_id, bool(body and body.notify))


@router.delete("/activities/{activity_id}/save", responses={200: {"model": R.ActivitySaveOut}})
async def unsave(activity_id: uuid.UUID, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.unsave(conn, me, activity_id)
