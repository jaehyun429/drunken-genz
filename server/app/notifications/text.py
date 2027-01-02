"""푸시 문구. 기획의 "1117 수정" 알림 표에 있는 예시 그대로다. 익명이라 상대 닉네임은 어디에도 넣지 않는다 (CLAUDE.local.md 9장).
   알림함 화면의 문구는 앱이 type·count·payload 로 만든다. 여기는 푸시에 실어 보내는 한 줄만."""
from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

FALLBACK = "새 알림이 있어요"


# 신고 삭제 사유 → "○○(으)로 확인되어" (소윤, 기능명세서 8.2 ⑦). '기타'는 사유를 안 넣음
_DELETED_AS = {"부적절하거나 불쾌한 내용": "부적절하거나 불쾌한 내용으로", "연락처·개인정보 요구": "연락처·개인정보 요구로",
               "홍보·광고": "홍보·광고로"}
_KST = timezone(timedelta(hours=9))


def body(type_: str, count: int = 1, activity_name: str | None = None, payload: dict | str | None = None) -> str:
    """알림 한 건의 푸시 문구. activity_name 은 받는 사람 본인의 활동 이름이다. payload 는 신고 알림(⑦)만 읽는다."""
    name = (activity_name or "").strip()
    p = json.loads(payload) if isinstance(payload, str) else (payload or {})
    if type_ == "new_question":
        return f"「{name}」에 질문이 왔어요" if name else "내 경험에 질문이 왔어요"
    if type_ == "answer":
        return "남긴 질문에 답변이 달렸어요"
    if type_ == "related_found":
        return f"담은 질문에 맞는 경험이 {count}개 생겼어요"
    if type_ == "helpful":
        return "누군가 내 경험이 도움이 됐다고 남겼어요"
    if type_ == "saved":
        return f"오늘 {count}명에게 내 경험이 도움이 됐어요"   # 담기 = 도움이 됐어요 (01/01 지은, POL-36)
    if type_ == "reminder":
        return f"「{name}」 이번 주 기록을 남겨볼까요?" if name else "이번 주 기록을 남겨볼까요?"
    if type_ == "draft":
        return "쓰다 만 기록이 있어요"
    # ⑦ 신고·이용 제한 (소윤 12/27, 문구는 기능명세서 8.2 그대로)
    if type_ == "report_received":
        return "신고를 접수했어요. 검토하고 결과를 알려드릴게요"
    if type_ == "report_deleted":
        return "신고한 글을 삭제했어요"
    if type_ == "content_deleted":
        why = _DELETED_AS.get(p.get("reason"))
        return f"{why} 확인되어 글이 삭제됐어요" if why else "신고 검토 결과 글이 삭제됐어요"
    if type_ == "report_restored":
        return "검토 결과 문제가 없어 글이 다시 보여요"
    if type_ == "write_restricted":
        try:
            d = datetime.fromisoformat(p["until"]).astimezone(_KST)
            return f"{d.month}월 {d.day}일까지 질문과 답변을 남길 수 없어요"
        except (KeyError, TypeError, ValueError):
            return "당분간 질문과 답변을 남길 수 없어요"
    if type_ == "restriction_lifted":
        return "이제 다시 질문하고 답변할 수 있어요"
    if type_ == "activity_new":          # 공식 활동 이름은 공개된 목록의 이름이라 문구에 넣어도 된다. TODO(기획): 문구
        a = str(p.get("activity_name") or "").strip()
        return f"담아둔 「{a}」에 새 경험이 {count}개 올라왔어요" if a else f"담아둔 활동에 새 경험이 {count}개 올라왔어요"
    return FALLBACK      # 모르는 종류 (verification, 커피챗 등 아직 안 만드는 것)

