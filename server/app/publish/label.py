"""흐리기 (소윤, 11/29 지은 "익명 경험 공개 방식" 3·5·6장). 카드를 보여 줄 때마다 공개 기록 수를 다시 세서 고른다.
   숫자는 db 함수 public_blur_counts → 뷰 experience_public.blur_counts. 기준(5)은 앱에 안 내려간다.

   - 직책: 같은 활동·같은 역할이 적으면 스냅샷의 role_broad 로
   - 기간: 운영기관이 있는 기록이고 같은 기관·같은 해가 적으면 숨김
   - 학교명(운영기관): 같은 기관 전체가 적으면 숨김
   기관 전체 수 >= 같은 해 수 라서 학교명이 숨겨지면 기간도 숨겨진다 (지은: 직책 → 연도 → 기관 순으로 흐림)"""
from __future__ import annotations

from ..constants import BLUR_MIN_RECORDS


def blur(card: dict, snap: dict, counts: dict | None) -> dict:
    """PublicCard 에 흐린 값을 넣는다 (card 를 고쳐서 돌려줌). counts 가 없으면(옛 뷰) 다 흐린다."""
    counts = counts or {}
    org = snap.get("official_org") if isinstance(snap.get("official_org"), dict) else None
    blurred = False

    role_few = counts.get("role_count", 0) < BLUR_MIN_RECORDS
    if role_few and snap.get("role_broad") and snap.get("role") != snap.get("role_broad"):
        card["role"] = snap["role_broad"]
        blurred = True

    period_hidden = org is not None and counts.get("year_count", 0) < BLUR_MIN_RECORDS
    card["period_start"] = None if period_hidden else snap.get("period_start")
    card["period_end"] = None if period_hidden else snap.get("period_end")
    card["period_hidden"] = period_hidden
    blurred |= period_hidden

    if card.get("official_activity") is not None:
        org_shown = org is not None and counts.get("org_count", 0) >= BLUR_MIN_RECORDS
        card["official_activity"]["org"] = org["name"] if org_shown else None
        card["official_activity"]["period"] = snap.get("official_period")   # 기수. 가렸으면 None
        blurred |= org is not None and not org_shown

    card["blurred"] = blurred      # 앱: "ⓘ 익명 보호를 위해 일부 정보는 넓게 표시돼요" 툴팁
    return card

