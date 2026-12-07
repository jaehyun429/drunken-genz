"""연락처 감지 (소윤, POST /pii-check · 공개 미리보기). 정규식만, LLM 안 씀 (CLAUDE.md 8장). 막지 않고 경고만.
   닉네임은 DB contact_like() 가 막는다 (같은 전화번호·이메일 모양)."""
from __future__ import annotations

import re
import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .auth import current_user_id

PATTERNS = {
    # 숫자 9자리 이상 (사이 - . 공백 허용). 010-1234-5678, 02 123 4567. db contact_like 와 같은 규칙
    "phone": re.compile(r"(?<!\d)\d(?:[\s.-]?\d){8,}(?!\d)"),
    "email": re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"),
    # @아이디, 또는 "인스타/카톡/오픈채팅 …: 아이디". TODO(기획): 어떤 SNS 까지 잡을지
    "sns": re.compile(r"(?<![A-Za-z0-9._%+-])@[A-Za-z0-9._]{3,30}"
                      r"|(?:인스타(?:그램)?|insta(?:gram)?|카톡|카카오톡|kakao(?:talk)?|오픈채팅|디엠|dm)"
                      r"\s*(?:아이디|id)?\s*[:：]?\s*[A-Za-z0-9._-]{3,30}", re.I),
}


def find(text: str | None) -> list[dict]:
    """[{type, span: [시작, 끝]}] 앞에서부터. 이메일 안의 @아이디는 sns 로 또 세지 않는다."""
    if not text:
        return []
    found = []
    for kind, pat in PATTERNS.items():
        for m in pat.finditer(text):
            if not any(f["span"][0] <= m.start() < f["span"][1] for f in found):
                found.append({"type": kind, "span": [m.start(), m.end()]})
    return sorted(found, key=lambda f: f["span"][0])


router = APIRouter(tags=["publish"])


class PiiReq(BaseModel):
    text: str = ""


@router.post("/pii-check")
async def pii_check(body: PiiReq, _: uuid.UUID = Depends(current_user_id)):
    return {"found": find(body.text)}
