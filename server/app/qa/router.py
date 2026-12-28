"""카드 Q&A 쓰기 (소윤, API 명세 2부 Q&A). 목록은 카드 상세 GET /cards/{id} 의 qa[]."""
from __future__ import annotations

import uuid
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .. import db
from .. import responses as R
from ..auth import current_user_id
from . import service

router = APIRouter(tags=["qa"])


class AskIn(BaseModel):
    experience_id: uuid.UUID
    question: str


class EditIn(BaseModel):
    question: str


class QaAnswerIn(BaseModel):    # 이름을 따로 둠: 질문 답(questions 의 AnswerIn)과 겹치면 앱 타입 이름이 app__..__AnswerIn 으로 바뀜
    answer: str


class ReportIn(BaseModel):
    qa_id: uuid.UUID
    target: Literal["question", "answer"]
    reason: str
    note: str | None = None
    block: bool = False


class HelpfulIn(BaseModel):
    chip: str
    text: str | None = None


@router.post("/qa", responses={200: {"model": R.CardQa}})
async def ask(body: AskIn, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.ask(conn, me, body.experience_id, body.question)


@router.patch("/qa/{qa_id}", responses={200: {"model": R.CardQa}})
async def edit(qa_id: uuid.UUID, body: EditIn, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.edit(conn, me, qa_id, body.question)


@router.delete("/qa/{qa_id}", responses={200: {"model": R.QaDeleted}})
async def delete(qa_id: uuid.UUID, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.delete(conn, me, qa_id)


@router.post("/qa/{qa_id}/answer", responses={200: {"model": R.CardQa}})
async def answer(qa_id: uuid.UUID, body: QaAnswerIn, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.answer(conn, me, qa_id, body.answer)


@router.delete("/qa/{qa_id}/answer", responses={200: {"model": R.CardQa}})
async def delete_answer(qa_id: uuid.UUID, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.delete_answer(conn, me, qa_id)


@router.post("/qa/{qa_id}/curious", responses={200: {"model": R.QaCurious}})
async def curious_on(qa_id: uuid.UUID, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.curious(conn, me, qa_id, True)


@router.delete("/qa/{qa_id}/curious", responses={200: {"model": R.QaCurious}})
async def curious_off(qa_id: uuid.UUID, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.curious(conn, me, qa_id, False)


@router.post("/qa/{qa_id}/helpful", responses={200: {"model": R.QaHelpful}})
async def helpful(qa_id: uuid.UUID, body: HelpfulIn, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.helpful(conn, me, qa_id, body.chip, body.text)


@router.post("/reports", responses={200: {"model": R.ReportOut}})
async def report(body: ReportIn, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.report(conn, me, body.qa_id, body.target, body.reason, body.note, body.block)


@router.get("/reports/{report_id}", responses={200: {"model": R.DeletedReport}})
async def deleted_report(report_id: uuid.UUID, me: uuid.UUID = Depends(current_user_id)):
    async with db.pool().acquire() as conn:
        return await service.deleted_report(conn, me, report_id)
