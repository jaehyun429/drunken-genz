"""연락처 감지·지우기 (소윤, POST /pii-check · 공개 미리보기). 정규식만, LLM 안 씀 (CLAUDE.md 8장).
   - 12/7 회의: 전화번호·이메일은 거른다. 학번·계좌 같은 긴 숫자는 거르지 않는다 → 전화번호는 한국 번호 모양만
   - 12/16: 연락처가 있으면 앱이 "지우고 보낼까요?" → 수락하면 응답의 cleaned 를 입력창에 다시 넣고, 사용자가 보고 보낸다
   닉네임은 DB contact_like() 가 막는다 (숫자 9자리+ 규칙 그대로, 12/7 결정)."""
from __future__ import annotations

import re
import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from . import responses as R
from .auth import current_user_id

_SEP = r"[\s.-]?"
_PHONE = (
    rf"(?:\+82{_SEP}|0)1[016789]{_SEP}\d{{3,4}}{_SEP}\d{{4}}"              # 휴대폰 010-1234-5678, +82 10-1234-5678
    rf"|(?:\+82{_SEP}|0)(?:2|[3-6][1-5]|70|50\d){_SEP}\d{{3,4}}{_SEP}\d{{4}}"   # 02·031~064·070·050x
    rf"|1[568]\d{{2}}{_SEP}\d{{4}}"                                       # 대표번호 1588-1234
)

PATTERNS = {
    "phone": re.compile(rf"(?<!\d)(?:{_PHONE})(?!\d)"),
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


def strip(text: str | None) -> str:
    """연락처를 지운 글. 남은 띄어쓰기·빈 괄호·문장부호 앞 공백을 정리한다. 연락처가 없으면 그대로."""
    if not text:
        return text or ""
    found = find(text)
    if not found:
        return text
    for f in reversed(found):
        a, b = f["span"]
        text = text[:a] + " " + text[b:]
    text = re.sub(r"\(\s*\)|\[\s*\]", " ", text)           # 번호만 있던 괄호
    text = re.sub(r"[ \t]+([,.!?)\]])", r"\1", text)       # "번호 ." → "."
    text = re.sub(r"[ \t]{2,}", " ", text)
    return "\n".join(line.strip() for line in text.split("\n")).strip()


router = APIRouter(tags=["publish"])


class PiiReq(BaseModel):
    text: str = ""


@router.post("/pii-check", responses={200: {"model": R.PiiCheck}})
async def pii_check(body: PiiReq, _: uuid.UUID = Depends(current_user_id)):
    """found: 찾은 연락처. cleaned: 지운 글 (12/16 필드 추가). 보낼 때 서버가 다시 검사한다."""
    return {"found": find(body.text), "cleaned": strip(body.text)}
