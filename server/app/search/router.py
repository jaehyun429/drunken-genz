"""GET /search — 찾아보기 검색 (API 명세 2부 탐색·카드, 기능명세서 19장)."""
from __future__ import annotations
import uuid
from fastapi import APIRouter, Depends

from .. import db
from .. import responses as R
from ..auth import current_user_id
from . import service

router = APIRouter(tags=["search"])


@router.get("/search", responses={200: {"model": R.SearchOut}})
async def search(q: str = "", group: str | None = None, cursor: str | None = None,
                 user_id: uuid.UUID = Depends(current_user_id)):
    """세 묶음(activities / content / qa). group 을 주면 그 묶음만 20개씩, 없으면 묶음마다 3개."""
    async with db.pool().acquire() as conn:
        return await service.search(conn, user_id, q, group, cursor)
