"""POST /related — 질문 하나에 붙는 남의 공개 경험 (API 명세 2부). 처음 열 때 계산하고 캐시."""
from __future__ import annotations
import uuid
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .. import db
from ..constants import RELATED_MAX
from .. import responses as R
from ..auth import current_user_id
from . import service

router = APIRouter(tags=["related"])


class RelatedIn(BaseModel):
    question_id: uuid.UUID
    filter: str = "all"      # all / same_role / different_role / genre:{장르}
    cursor: str | None = None  # 앞 응답의 next_cursor 그대로. 없으면 처음부터 (EXP-01d 더보기, 12/10)
    limit: int = RELATED_MAX   # 1~RELATED_PAGE_MAX


@router.post("/related", responses={200: {"model": R.RelatedOut}})
async def related(body: RelatedIn, user_id: uuid.UUID = Depends(current_user_id)):
    """items 는 관련 큰 순서로 limit 개(기본 10). 맞는 게 없으면 빈 목록. reason 은 null 일 수 있다.
       next_cursor 가 있으면 그 값을 cursor 로 다시 보내 이어 받는다 (EXP-01d). 전체는 최대 RELATED_LIST_MAX 개."""
    async with db.pool().acquire() as conn:
        items, next_cursor = await service.get_related(conn, user_id, body.question_id, body.filter,
                                                       body.cursor, body.limit)
    return {"items": items, "next_cursor": next_cursor}
