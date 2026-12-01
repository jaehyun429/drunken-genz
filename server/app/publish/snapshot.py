"""공개 스냅샷 (소윤) — 공개 확정 순간 experience 행을 복사한 것. experience.published_snapshot 에 들어간다.
   나중에 원본을 고쳐도 공개본은 안 바뀐다 (CLAUDE.md 8장). 남에게 보이는 카드 내용은 전부 여기서 나온다.

   키 이름은 experience 컬럼과 같다 — 재현 cards/public.py·embedding/text.py 가 이 이름으로 읽는다.
   넣지 않는 것: id·user_id (누구 것인지는 뷰의 user_id 로만), 사진 (공개는 나중, 13장), pinned, 공개 설정,
   시각들. 원본 글자는 가림을 받아들인 칸이면 남지 않는다 (가린 값으로 바뀐 채 복사).

   v2 (11/29 지은 "익명 경험 공개 방식"):
   - 공식 활동을 고른 기록은 activity_name 에 공식 이름이 들어간다. 자유 입력 활동명은 본인 카드에서만
   - official_org: 운영기관 {id, name}. 학교명 숨김(show_org=false)을 고르면 None
   - role_broad: 같은 활동·역할이 적을 때 카드에 대신 보일 넓은 직책. 볼 때마다 publish/label.py 가 고른다"""
from __future__ import annotations

from ..constants import SNAPSHOT_VERSION

# 스냅샷에 들어가는 experience 칸. 순서는 의미 없음
SNAPSHOT_FIELDS = (
    "status", "activity_name", "official_period", "genre", "type", "role", "period_start", "period_end", "place",
    "did_chips", "did_notes", "custom_chips", "conditions",
    "situation_chips", "situation_notes", "emotion_chips", "one_liner", "ai_tags",
)
# 가림 값으로 바꿀 수 있는 칸 (익명 처리가 제안하는 곳). 나머지 칸은 바꾸지 않는다
# 기수는 넓힐 말이 없어서 가리면 None (카드에서 빠짐). 미리보기에서 늘 가릴지 묻는다 (11/20 (a)안)
MASKABLE_FIELDS = ("activity_name", "official_period", "role", "place", "one_liner")

# 분야 → 넓은 직책. "행사기획팀 팀장" → "행사 운영 담당" (CLAUDE.md 8장)
# TODO(기획): 분야마다 넓힌 말. 지금은 분야 이름에서 만든 임시 말
ROLE_BROAD_BY_GENRE = {
    "행사 운영": "행사 운영 담당", "개발·IT": "개발 담당", "디자인·콘텐츠": "디자인·콘텐츠 담당",
    "음악·공연": "공연 담당", "연구·실험": "연구 담당", "교육·멘토링": "교육 담당",
    "경영·마케팅": "기획·마케팅 담당", "서비스·응대": "서비스 담당", "기타": "참여자",
}


def make_snapshot(exp: dict, official: dict | None = None, replaced: dict[str, str | None] | None = None,
                  org: dict | None = None) -> tuple[dict, list[str]]:
    """experience 행 → (published_snapshot, masked).
       official: 연결된 공식 활동 행 {id, name, status} 또는 None.
       org: 연결된 운영기관 {id, name} 또는 None. exp["show_org"] 가 False 면 안 넣음.
       replaced: 사용자가 받아들인 가림 {칸: 가린 값} (기수는 None). masked 는 가린 칸 이름 목록뿐 (원래 글자는 어디에도 안 남김)."""
    replaced = replaced or {}
    bad = set(replaced) - set(MASKABLE_FIELDS)
    if bad:
        raise ValueError(f"가릴 수 없는 칸: {sorted(bad)}")
    snap = {k: _copy(exp.get(k)) for k in SNAPSHOT_FIELDS}
    snap.update(replaced)
    if official:
        snap["activity_name"] = official["name"]        # 자유 입력 활동명은 남에게 안 보임 (지은 2장)
        snap["official_activity"] = {"id": str(official["id"]) if official.get("id") else None,
                                     "name": official["name"], "verified": official.get("status") == "verified"}
    else:
        snap["official_activity"] = None
    snap["official_org"] = ({"id": str(org["id"]), "name": org["name"]}
                            if official and org and exp.get("show_org", True) else None)
    snap["role_broad"] = ROLE_BROAD_BY_GENRE.get(exp.get("genre") or "", "참여자")
    snap["snapshot_version"] = SNAPSHOT_VERSION
    return snap, sorted(replaced)


def _copy(v):
    """list/dict 는 새로 만들어 원본과 끊는다 (asyncpg 가 준 값을 나중에 고쳐도 스냅샷이 안 바뀌게)."""
    if isinstance(v, (list, tuple)):
        return list(v)
    if isinstance(v, dict):
        return dict(v)
    return v
