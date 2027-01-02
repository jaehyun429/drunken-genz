"""재현·소윤 API 의 응답 모양 (API 명세 0번 PublicCard, 1.8, 2부). 앱 타입(app-types/server-api.ts)을 뽑으려고 둔다.

라우터에는 responses={200: {"model": ...}} 로만 붙인다. 응답을 이 모델로 거르지 않으니 서버가 내려주는 값은 그대로다.
대신 통합 테스트가 실제 응답을 이 모델로 검사한다 (extra="forbid": 서비스 코드에 필드를 더하면 여기도 더해야 테스트가 통과).
"""
from __future__ import annotations
from typing import Literal

from pydantic import BaseModel, ConfigDict


class _Out(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------- 공개 카드 ----------

class OfficialActivity(_Out):
    id: str | None = None            # 공식 활동 id (01/02 B-21). 활동 페이지 GET /v1/activities/{id} 로 갈 때. 11/29 전 스냅샷은 null
    name: str
    verified: bool
    org: str | None = None           # 운영기관. 흐렸으면 null
    period: int | None = None        # 기수. 가렸으면 null


class PublicCard(_Out):
    """탐색 목록, 카드 상세, 관련 경험, 검색에서 같은 모양."""
    experience_id: str
    activity_name: str | None
    genre: str | None
    role: str | None                 # 흐렸으면 넓힌 말
    did_chips: list[str]
    one_liner: str | None
    official_activity: OfficialActivity | None
    published_at: str | None
    accept_questions: bool
    qa_count: int
    is_mine: bool
    period_start: str | None         # "2026-03"
    period_end: str | None
    period_hidden: bool
    blurred: bool                    # true 면 "익명 보호를 위해 일부 정보는 넓게 표시돼요"


class CardList(_Out):
    items: list[PublicCard]
    next_cursor: str | None          # null 이면 끝


class CardDetailBody(_Out):
    situation_chips: list[str]
    situation_notes: dict[str, str] | None
    emotion_chips: list[str]
    conditions: dict
    did_notes: dict[str, str]
    flow_summary: str | None
    status: str | None
    type: str | None
    period_start: str | None
    period_end: str | None
    place: str | None


class HelpfulReason(_Out):
    chip: str                        # 라디오 5개 중 하나 (POL-14)
    text: str | None                 # '기타'일 때만


class CardQa(_Out):
    """카드 Q&A 하나 (소윤, 12/27). 카드 상세 qa[] 와 POST /qa 등이 같은 모양. 질문 유형(type)은 12/22 명세에서 빠짐."""
    id: str
    question: str
    answer: str | None                        # answer_hidden 이면 null
    answer_hidden: bool                       # 내가 신고해 검토 중인 답변. true 면 '신고한 답변이에요'
    status: Literal["waiting", "answered"]   # 14일 접기 없음 (12/22)
    created_at: str
    answered_at: str | None                   # 처음 답한 시각
    answer_edited: bool                       # true 면 '수정됨'
    asker_nickname: str                       # 익명 닉네임 "부지런한 펭귄". 사람마다 고정
    is_mine: bool                             # 내가 남긴 질문
    curious_count: int                        # 나도 궁금해요 수
    i_curious: bool                           # 내가 눌렀는지
    i_helpful: bool                           # 내가 이 답변에 👍를 남겼는지 (답변마다 1번)
    helpful_count: int                        # 👍 수. 모두에게 (피그마 QA-01 '👍 100')
    helpful_reasons: list[HelpfulReason]      # 받은 이유. 카드 주인에게만, 남에게는 []


class CardDetail(_Out):
    card: PublicCard
    detail: CardDetailBody
    qa: list[CardQa]
    my_reaction: str | None
    my_reaction_note: str | None
    my_help_reason: HelpfulReason | None = None   # 내가 남긴 '도움이 됐어요' 이유 (QA-03a)
    helped_at: str | None = None          # 내가 담은 시각 ('도움이 됐어요' = 담기, POL-36)
    helpful_reactions: int | None = None      # 내 카드일 때만: '도움이 됐어요' 반응 수 (EXP-02-⑥ 12/10). 남의 카드는 null


class ActivityQa(CardQa):
    experience_id: str                        # 어느 카드에 달린 Q&A 인지


class ActivityInfo(_Out):
    id: str
    name: str
    organizer: str | None
    genre: str | None
    type: str | None
    url: str | None = None                    # 공식 페이지 주소 (01/02 S-07). 없으면 null → "공식 페이지 보기" 숨김
    experience_count: int | None              # 공개된 기록 수. 5개 미만이면 null


class ActivityReviewPage(_Out):
    items: list[PublicCard]
    total: int
    next_cursor: str | None


class ActivityQaPage(_Out):
    items: list[ActivityQa]
    total: int
    next_cursor: str | None


class ActivityPageOut(_Out):
    """활동 페이지 (ACT-01). group 으로 한 묶음만 부르면 다른 묶음은 null."""
    activity: ActivityInfo
    few: bool                                 # 공개 경험이 적음 → ACT-01a '알려드릴까요?'
    saved: bool                               # 내가 담았는지 (POL-28)
    notify: bool                              # 새 경험 알림을 켰는지
    reviews: ActivityReviewPage | None        # few 면 null (POL-18: 경험이 적은 활동은 모아 보여주지 않음)
    qa: ActivityQaPage | None
    similar: list[ActivityInfo] = []          # few 일 때 같은 분야의 공식 활동 (ACT-01a-③)


class ActivityListOut(_Out):
    """분야로 둘러보기 (EXP-03-⑥)."""
    items: list[ActivityInfo]


class ActivitySaveOut(_Out):
    activity_id: str
    saved: bool
    notify: bool


class SavedActivity(ActivityInfo):
    notify: bool
    saved_at: str


class SavedActivitiesOut(_Out):
    items: list[SavedActivity]


class HelpOut(_Out):
    """PUT·DELETE /cards/{id}/help, POST /cards/{id}/help/reason."""
    experience_id: str
    helped: bool
    helped_at: str | None
    reason: HelpfulReason | None


class HelpedItem(_Out):
    card: PublicCard
    helped_at: str
    reason: HelpfulReason | None


class HelpedList(_Out):
    items: list[HelpedItem]
    next_cursor: str | None


class ReachReason(_Out):
    id: str
    experience_id: str
    activity_name: str
    chip: str
    text: str | None
    created_at: str


class ReachOut(_Out):
    """GET /reach. 누가 남겼는지는 없다."""
    helped_count: int
    question_count: int
    frequent: list[str]
    reasons: list[ReachReason]
    next_cursor: str | None


class ReactionOut(_Out):
    experience_id: str
    chip: str
    note: str | None


# ---------- 관련 경험 ----------

class RelatedItem(_Out):
    card: PublicCard
    reason: str | None


class RelatedOut(_Out):
    items: list[RelatedItem]
    next_cursor: str | None      # 다음 장 cursor. null 이면 끝 (EXP-01d 더보기)


# ---------- 찾아보기 검색 (GET /search) ----------

class SearchMatch(_Out):
    """걸린 곳. text[start:end] 를 굵게. key 는 보강글일 때 어느 칩의 보강인지, 나머지는 null."""
    field: str
    key: str | None
    text: str
    start: int
    end: int


class SearchActivity(_Out):
    id: str
    name: str
    organizer: str | None
    genre: str | None
    type: str | None
    experience_count: int | None     # 공개된 기록 수. 적으면 null
    matches: list[SearchMatch]       # 별칭으로 걸리면 빈 목록


class SearchContent(_Out):
    card: PublicCard
    matches: list[SearchMatch]


class SearchQa(_Out):
    id: str
    experience_id: str
    activity_name: str | None
    question: str
    answer: str | None
    status: Literal["answered", "waiting"]
    is_mine: bool
    matches: list[SearchMatch]
    answer_hidden: bool = False        # 내가 신고해 검토 중인 답변. true 면 answer 는 null


class SearchActivityPage(_Out):
    items: list[SearchActivity]
    total: int
    next_cursor: str | None


class SearchContentPage(_Out):
    items: list[SearchContent]
    total: int
    next_cursor: str | None


class SearchQaPage(_Out):
    items: list[SearchQa]
    total: int
    next_cursor: str | None


class SearchOut(_Out):
    """group 을 주면 그 묶음만 채우고 나머지는 null. group 없으면 세 묶음 모두."""
    activities: SearchActivityPage | None
    content: SearchContentPage | None
    qa: SearchQaPage | None
    suggestions: list[SearchActivity] = []    # 세 묶음이 다 비었을 때 글자가 비슷한 공식 활동 최대 3개 (EXP-03b-②)


# ---------- 질문 ----------

class BatchStarted(_Out):
    batch_id: str
    status: Literal["pending"]
    generation: int | None = None    # 이미 만드는 중이면 없음
    note: str | None = None          # "이미 생성 중"


class AnswerOut(_Out):
    id: str
    answered_at: str


class SavedQuestion(_Out):
    """question 테이블 컬럼 이름 그대로."""
    id: str
    experience_id: str | None
    source_activity_name: str | None
    type: str
    axis: str | None
    text: str
    source: str | None
    memo: str | None
    is_done: bool
    done_dismissed: bool
    linked_experience_id: str | None
    related_new: bool
    created_at: str


# ---------- 분석 ----------

class Evidence(_Out):
    experience_id: str
    activity_name: str
    log_id: str | None
    log_date: str | None


class Pattern(_Out):
    id: str
    text: str
    evidence: list[Evidence]
    feedback: Literal["yes", "edit", "no", "later"] | None
    edited_text: str | None
    reask: Literal["more_evidence", "repeated"] | None
    reask_new_count: int | None


class Criteria(_Out):
    private: str | None
    public: str | None
    retry_left: int = 0        # 오늘 '아니에요 → 새 문장'을 더 받을 수 있는 횟수 (하루 3회, 한국 시간)
    feedback: Literal["yes", "edit", "later"] | None = None   # 응답 (ANA-01-④). 아니에요는 /analysis/criteria/retry
    edited_private: str | None = None     # '수정할게요'로 고친 문장. 화면에는 이것을 먼저 보여 준다
    edited_public: str | None = None
    reask: bool = False        # '아직 모르겠어요' 뒤 근거가 늘었음 → 다시 묻기 (15장)


class CriteriaOut(_Out):
    criteria: Criteria


class AnalysisOut(_Out):
    locked: bool
    record_count: int
    patterns: list[Pattern]
    criteria: Criteria
    saved_questions: list[SavedQuestion]
    last_updated: str | None
    has_new_records: bool
    reask_count: int


class FeedbackPattern(Pattern):
    hidden: bool


class FeedbackOut(_Out):
    pattern: FeedbackPattern


class QaDeleted(_Out):
    id: str
    deleted: Literal[True]


class ReportOut(_Out):
    qa_id: str
    target: Literal["question", "answer"]
    blocked: bool


class DeletedReport(_Out):
    """글 삭제 안내 (QA-05a). 삭제된 내 글만."""
    report_id: str
    target: Literal["question", "answer"]
    content: str                     # 지워진 글
    reason: str | None               # 삭제 사유 (신고 사유 4개 중)
    strikes: int                     # 지금 인정된 신고 횟수
    restricted_until: str | None     # 글쓰기 제한이면 풀리는 시각


class QaHelpful(_Out):
    qa_id: str
    i_helpful: Literal[True]


class QaCurious(_Out):
    qa_id: str
    curious_count: int
    i_curious: bool


# ---------- 소윤: 공식 활동 검색 (명세 1.8) ----------

class ActivityItem(_Out):
    id: str
    name: str
    organizer: str | None
    record_count: int | None         # 기준보다 적으면 null
    genre: str | None
    type: str | None
    has_orgs: bool                   # 12/7 뒤로 늘 false


class ActivitySearch(_Out):
    items: list[ActivityItem]


# ---------- 소윤: 연락처 검사 ----------

class PiiFound(_Out):
    type: Literal["phone", "email", "sns"]
    span: list[int]                  # [시작, 끝]


class PiiCheck(_Out):
    found: list[PiiFound]
    cleaned: str                     # 연락처를 지운 글


# ---------- 소윤: 공개 (API 명세 2부) ----------

class MaskSuggestion(_Out):
    field: str
    original: str
    suggested: str | None            # 기수는 null (카드에서 빠짐)
    reason: str                      # "기수" / "학교 이름"


class PiiWarning(_Out):
    field: str
    chip: str | None = None          # did_notes·situation_notes 는 어느 칩의 보강인지, custom_chips·situation_chips 는 그 칩 글자
    pattern: Literal["phone", "email", "sns"]


class PublishPreview(_Out):
    preview: PublicCard
    mask_suggestions: list[MaskSuggestion]
    pii_warnings: list[PiiWarning]
    preview_hash: str


class PublishConfirm(_Out):
    experience_id: str
    visibility: Literal["anonymous", "profile"]
    published_at: str
    accept_questions: bool
    masked: list[str]                # 가린 칸 이름


class Unpublish(_Out):
    experience_id: str
    visibility: Literal["private"]


class PublishSettings(_Out):
    experience_id: str
    accept_questions: bool


class PublishStatus(_Out):
    experience_id: str
    visibility: Literal["private", "anonymous", "profile"]
    published_at: str | None
    accept_questions: bool
    changed_since_publish: bool      # true 면 "다시 공개할까요?"
