// 저장소 인터페이스 (ROADMAP P2 그림: src/api/* = 서버와 대화하는 유일한 곳). 훅·화면은 이것만 본다
// 영역마다 real / mock 두 구현이 같은 인터페이스를 따른다. 어느 쪽을 쓸지는 src/api/index.ts 한 곳
// 에러는 전부 AppError { code } 로 던진다 (ROUTING 6장). 입력·출력은 앱 모델 (camelCase)
// Supabase 직접 경로(내 경험·질문 목록·알림함·내 프로필·회차 기록)는 초대가 오면 P2-T1 Supabase 절반과 같이 추가
import type {
  ExperienceQuestions,
  ExperienceLog,
  ExperienceLogInput,
  MyQuestion,
  QuestionPatch,
  ActivitySearchItem,
  ExperienceInput,
  MyExperience,
  Analysis,
  AnalysisPreview,
  Criteria,
  CriteriaFeedback,
  AnswerResult,
  BatchStarted,
  Card,
  CardDetail,
  CardHelpReason,
  HelpedCard,
  Reach,
  FlowSummary,
  AnswerHelpfulInput,
  Page,
  Pattern,
  PatternFeedback,
  PiiCheck,
  PublicProfile,
  PublishConfirmResult,
  PublishPreview,
  PublishSettingsResult,
  PublishStatus,
  Visibility,
  QaAskInput,
  QaCuriousState,
  ReportResult,
  DeletedReport,
  CardQa,
  Reaction,
  RelatedCard,
  ReportInput,
  ReportTarget,
  ActivityPage,
  ActivitySaveState,
  GenreActivity,
  SearchResult,
  SummarizeSuggestion,
  UnpublishResult,
  NotificationSettings,
  Reminder,
  InboxItem,
  MyProfile,
  MyProfilePatch,
  HomeWeekData,
  SavedActivity,
  MyExperienceBrief,
} from '@/models';

// ── 서버에 있는 것 (재현) ──
export type CardListParams = { genre?: string; roleFilter?: 'same' | 'different'; cursor?: string };
// filter: all · same_role · different_role · genre:{분야}
export type RelatedParams = { questionId: string; filter?: string; cursor?: string; limit?: number };
export type SearchGroupName = 'all' | 'activities' | 'content' | 'qa';
export type SearchParams = { q: string; group?: SearchGroupName; cursor?: string };

export interface CardRepo {
  list(params?: CardListParams): Promise<Page<Card>>;
  detail(experienceId: string): Promise<CardDetail>;
  react(input: { experienceId: string; chip: string; note?: string | null }): Promise<Reaction>;
  related(params: RelatedParams): Promise<Page<RelatedCard>>;
  search(params: SearchParams): Promise<SearchResult>;
}

// 카드의 '도움이 됐어요' = 반응 + 담기 (POL-36) 와 닿은 곳 (VAL-01). 서버 미구현 (팀_질문 R-08·S-12)
// Q&A 답변의 👍 는 QaRepo.answerHelpful — 담기 아님
export interface CardHelpRepo {
  // false 면 화면이 '준비 중' (아래 함수들을 부르지 않음)
  ready: boolean;
  // 반응 + 담기를 한 번에. 다시 불러도 그대로. 내 카드면 VALIDATION_FAILED
  mark(experienceId: string): Promise<void>;
  // 반응·담기·이유를 같이 지움
  cancel(experienceId: string): Promise<void>;
  // 내가 그 카드에 남긴 이유 (없으면 null)
  reason(experienceId: string): Promise<CardHelpReason | null>;
  // 한 번만 → HELPFUL_ALREADY_SENT. 먼저 mark 가 돼 있어야 함
  setReason(experienceId: string, reason: CardHelpReason): Promise<void>;
  // 도움이 된 경험, 최근에 누른 순 (ARC-03). 비공개로 바뀐 카드·차단 관계는 빠짐
  list(params?: { cursor?: string }): Promise<Page<HelpedCard>>;
  // 내 경험이 닿은 곳: 전체 또는 카드 하나 (VAL-01·01a). 내 카드가 아니면 NOT_FOUND
  reach(params?: { experienceId?: string; cursor?: string }): Promise<Reach>;
}

// 내 질문 목록 (Supabase 직접, P2-T6). 읽기만 — Claude 안 부름
export interface MyQuestionsRepo {
  // 남의 경험·없는 경험 → NOT_FOUND
  forExperience(params: { userId: string; experienceId: string }): Promise<ExperienceQuestions>;
  // 질문 하나 (EXP-01d). 남의 것·없음 → NOT_FOUND
  getOne(params: { userId: string; id: string }): Promise<MyQuestion>;
  // 담기·메모·해봤어요 연결·알림 (EXP-01a·b·c). 담기 20개 넘으면 DB 트리거가 QUESTION_SAVE_LIMIT
  update(params: { userId: string; id: string; patch: QuestionPatch }): Promise<MyQuestion>;
  // 내 질문 전부 (보관소: 경험마다 질문 수, 담은 질문 ARC-02). 읽기만
  listAll(params: { userId: string }): Promise<MyQuestion[]>;
  // 담은 질문 수 (EXP-01a "담은 질문 N개")
  savedCount(params: { userId: string }): Promise<number>;
}

// 서버 (재현). regenerate·retry 는 Claude 를 부름 (💰)
// 회차 기록 (Supabase 직접 experience_log, REC-09·09a). 쓰기는 진행 중 경험만 (RLS) — 끝난 경험이면 FORBIDDEN
export interface LogRepo {
  // 새 규칙(한 일 필수·감정 선택)대로 저장할 수 있는지. real 은 DB 가 바뀔 때까지 false (B-14)
  saveReady: boolean;
  listMine(params: { userId: string; experienceId: string }): Promise<ExperienceLog[]>;
  // id 는 화면이 열릴 때 앱이 만든 UUID. 다시 보내서 23505(이미 있음)면 성공으로 본다
  createMine(params: { userId: string; id: string; experienceId: string; input: ExperienceLogInput }): Promise<void>;
}

export interface QuestionRepo {
  // 429 QUESTION_REGEN_LIMIT (details.limit·window_hours)
  regenerate(experienceId: string): Promise<BatchStarted>;
  retry(experienceId: string): Promise<BatchStarted>;
  // 더 적어보기 답 (write_more 질문만)
  answer(questionId: string, text: string): Promise<AnswerResult>;
}

export interface AnalysisRepo {
  get(options?: { force?: boolean }): Promise<Analysis>;
  feedback(input: { patternId: string; feedback: PatternFeedback; editedText?: string | null }): Promise<Pattern>;
  // 선택 기준 문장: 맞아요·수정할게요·아직 모르겠어요 (edit 는 보낸 문장만 바뀜). Claude 안 부름
  criteriaFeedback(input: { feedback: CriteriaFeedback; editedPrivate?: string | null; editedPublic?: string | null }): Promise<Criteria>;
  // '아니에요' → 새 문장 (💰 Claude, 하루 3회 → ANALYSIS_CRITERIA_LIMIT)
  criteriaRetry(): Promise<Criteria>;
  // 홈 카드: DB analysis_run·analysis_pattern + 기록 수만 읽음 (Claude 안 부름, RLS 내 것만)
  preview(input: { userId: string }): Promise<AnalysisPreview>;
  // 저장된 공개용 선택 기준 문장 (내보내기 EXP-DT-②, 12/29). DB analysis_run.criteria 직접 — Claude 안 부름. 분석 전이면 null
  publicSentence(input: { userId: string }): Promise<string | null>;
  // 그중 내가 확인한 것만 (프로필 한 문장 PRF-02). 없으면 null
  confirmedSentence(input: { userId: string }): Promise<string | null>;
}

// ── 서버에 있는 것 (소윤, 응답 타입은 손으로) ──
export type ConfirmInput = {
  experienceId: string;
  visibility: 'anonymous' | 'profile';
  // 없는 제안은 받아들인 것으로 봄
  maskDecisions: Record<string, 'accept' | 'keep'>;
  acceptQuestions: boolean;
  previewHash: string;
};

export interface PublishRepo {
  // profile + 학교 인증 없음 → 403 PROFILE_VERIFICATION_REQUIRED
  preview(experienceId: string, visibility: 'anonymous' | 'profile'): Promise<PublishPreview>;
  // 미리보기와 결과가 다르면 409 PUBLISH_PREVIEW_STALE (details = 새 미리보기 응답 통째)
  confirm(input: ConfirmInput): Promise<PublishConfirmResult>;
  unpublish(experienceId: string): Promise<UnpublishResult>;
  settings(experienceId: string, acceptQuestions: boolean): Promise<PublishSettingsResult>;
  status(experienceId: string): Promise<PublishStatus>;
}

// 앞으로 쓰는 기록의 기본 공개 범위 (결정표 8-2). null = 정해 둔 것 없음. DB 칸이 아직 없음 → 이 기기에만 저장 (명세_차이 B-24)
export interface PublishDefaultRepo {
  get(userId: string): Promise<Visibility | null>;
  set(params: { userId: string; visibility: Visibility | null }): Promise<void>;
}

export interface ActivityRepo {
  // 2글자 미만이면 빈 목록
  search(q: string): Promise<ActivitySearchItem[]>;
  // 분야로 둘러보기 (EXP-03-⑥). Claude 안 부름
  byGenre(genre: string): Promise<GenreActivity[]>;
  // 활동 페이지 (ACT-01). group 이 없으면 후기·Q&A 2개씩, reviews·qa 면 그 묶음만 cursor 로. Claude 안 부름
  page(activityId: string, opts?: { group?: 'reviews' | 'qa'; cursor?: string }): Promise<ActivityPage>;
  // 활동 담기 (POL-28). 다시 보내면 notify 만 바뀜
  save(activityId: string, notify: boolean): Promise<ActivitySaveState>;
  unsave(activityId: string): Promise<ActivitySaveState>;
  // 담은 활동 (보관소, N8). 최근에 담은 순, 목록에서 내려간 활동은 서버가 뺌
  saved(): Promise<SavedActivity[]>;
}

export interface PiiRepo {
  check(text: string): Promise<PiiCheck>;
}

// ── 서버 미구현 7개 (소윤) → 서버가 생길 때까지 mock 만 ──
export interface ProfileRepo {
  // 차단 관계면 404 NOT_FOUND
  getPublic(userId: string): Promise<PublicProfile>;
}

export interface RecordAiRepo {
  // 5초 초과·실패 → 503 AI_UNAVAILABLE (화면은 조용히 건너뜀)
  summarize(experienceId: string): Promise<SummarizeSuggestion>;
  flowSummary(experienceId: string): Promise<FlowSummary>;
}

// 카드 Q&A (소윤 서버, 12/29 real). Claude 안 부름. 질문자는 익명 — 응답에 asker_id 없음
export interface QaRepo {
  // 질문 받기 꺼짐 403 · 하루·카드당 한도 429 · 연락처 400 VALIDATION_FAILED(details.pii) · 글쓰기 제한 403 WRITE_RESTRICTED · 내 카드 400
  ask(input: QaAskInput): Promise<CardQa>;
  // 내 질문 수정·삭제 — 답변이 달렸으면 403 FORBIDDEN (서버도 막음, QA-01-⑥)
  edit(qaId: string, question: string): Promise<CardQa>;
  remove(qaId: string): Promise<void>;
  // 카드 주인만. 이미 답이 있으면 수정('수정됨', 알림 다시 안 감)
  answer(qaId: string, answer: string): Promise<CardQa>;
  // 답변 삭제 → '답변을 기다리고 있어요', 받은 👍·이유도 같이 지워짐 (QA-04c)
  deleteAnswer(qaId: string): Promise<CardQa>;
  // 나도 궁금해요 켬·끔 (1인 1회, 내 질문·내 카드는 400)
  curious(qaId: string, on: boolean): Promise<QaCuriousState>;
  // 작성자 답변에 👍 + 이유. 답변마다 1번 → 409 HELPFUL_ALREADY_SENT (명세_차이 B-19)
  answerHelpful(qaId: string, input: AnswerHelpfulInput): Promise<void>;
}

export interface ReportRepo {
  // 지금 신고를 받을 수 있는 대상. 여기 없으면 화면이 '준비 중'
  targets: readonly ReportTarget[];
  // 신고(+차단). 같은 글을 다시 신고해도 그대로. 신고한 글은 내 화면에서 바로 숨김 (서버)
  report(input: ReportInput): Promise<ReportResult>;
  // 글 삭제 안내 (QA-05a). 내 글이 삭제된 신고만, 아니면 NOT_FOUND
  deleted(reportId: string): Promise<DeletedReport>;
}

// 보관소 — 내 경험 (Supabase 직접, 읽기만. P2-T4). userId 를 받아 쿼리에도 "내 것만"을 건다 (RLS 에만 기대지 않음)
export type ArchiveListParams = { userId: string; cursor?: string };
export interface ArchiveRepo {
  // 최신순(created_at desc, id desc), ARCHIVE_PAGE_SIZE 씩. cursor 는 "created_at|id" (명세_차이 B-01)
  listMine(params: ArchiveListParams): Promise<Page<MyExperience>>;
  // 없거나 남의 것 → NOT_FOUND (화면은 이동하지 않고 안에서 표시, ROUTING 6장)
  getMine(params: { userId: string; id: string }): Promise<MyExperience>;
  // 기록 저장 (P2-T5a). id 는 DB 가 만든다 (앱 id 를 못 보냄 — 명세_차이 B-03). 두 번 부르면 두 행 → 훅이 다시 시도 안 함
  // userId 는 mock 이 행 주인을 정할 때만 씀 — real 은 보내지 않고 DB 기본값(auth.uid())
  createMine(params: { userId: string; input: ExperienceInput }): Promise<MyExperience>;
  // 저장 후 수정. lastUpdatedAt = 마지막으로 받은 updated_at 글자 그대로. 그 사이 바뀌었으면(0행) VERSION_CONFLICT
  updateMine(params: { userId: string; id: string; input: ExperienceInput; lastUpdatedAt: string }): Promise<MyExperience>;
  // 상단 고정 (ARC-④). pinned 만 바꿈 — 버전 확인 안 함 (내용 수정이 아니라서)
  setPinned(params: { userId: string; id: string; pinned: boolean }): Promise<void>;
  // 삭제 (ARC-⑥, T5b). 회차 기록·질문은 DB 가 같이 지움(on delete cascade). 공개 중이면 DB 웹훅이 서버에 알림. 없으면 NOT_FOUND
  deleteMine(params: { userId: string; id: string }): Promise<void>;
  // 내 경험 가볍게 전부 (id·이름·분야·상태·공개 범위·시작 달·만든 시각), 최신순, EXPERIENCE_BRIEF_MAX 까지 (12/29)
  listBrief(params: { userId: string }): Promise<MyExperienceBrief[]>;
}

// 알림 설정 (Supabase 직접, 내 행만 — N2·N3). 행이 없을 수 있어 쓰기는 upsert
export interface NotificationSettingsRepo {
  get(userId: string): Promise<NotificationSettings>;
  // 활동 하나의 리마인드를 넣거나(reminder) 끔(null). 다른 활동 키는 그대로
  setReminder(params: { userId: string; experienceId: string; reminder: Reminder | null }): Promise<NotificationSettings>;
  // 앱 푸시 전체 on/off, 분류 하나 on/off (types 는 그 키만 바꾸고 다른 키 보존)
  update(params: { userId: string; pushEnabled?: boolean; type?: { key: string; on: boolean } }): Promise<NotificationSettings>;
  // 로그아웃 때 이 기기 push_device 행 지우기 (N7). 행이 없어도 성공
  removeDevice(params: { userId: string; deviceId: string }): Promise<void>;
}

// 알림함 (Supabase 직접, 내 행만 — N4). 30일 보관은 서버·pg_cron 이 지움. 앱은 read 만 바꿈
export interface InboxRepo {
  // 최신순 INBOX_PAGE_SIZE 씩, cursor = "created_at|id" (보관소와 같은 방식)
  list(params: { userId: string; cursor?: string }): Promise<Page<InboxItem>>;
  unreadCount(userId: string): Promise<number>;
  // ids 를 읽음으로 (없으면 내 안 읽은 것 전부). read=false 는 개발용 되돌리기만
  setRead(params: { userId: string; ids?: string[]; read: boolean }): Promise<void>;
}

// 내 프로필 (Supabase 직접 — 명세 1.7, N5). 남의 프로필은 ProfileRepo(서버)
export interface MyProfileRepo {
  get(userId: string): Promise<MyProfile>;
  // 닉네임 중복 → NICKNAME_TAKEN, 글자 수·연락처 → VALIDATION_FAILED (DB_CONSTRAINTS)
  update(params: { userId: string; patch: MyProfilePatch }): Promise<MyProfile>;
}

// 홈 이번 주 (Supabase 직접, N6). since = 이번 주 시작(한국 시간 월요일 0시)의 UTC 시각, sinceDate = 그 날짜
export interface HomeRepo {
  week(params: { userId: string; since: string; sinceDate: string }): Promise<HomeWeekData>;
}

// 계정 삭제 (탈퇴). 지금은 웹 요청 페이지, 서버 API 가 생기면 앱 안에서 바로 삭제 — 화면은 결과의 kind 만 본다
export type AccountDeletion = { kind: 'web'; url: string } | { kind: 'deleted' };
export interface AccountRepo {
  // false 면 설정에 '계정 삭제'를 안 보임 (주소가 아직 없을 때)
  canDelete: boolean;
  // true = 앱 안에서 끝나지 않고 요청 웹 페이지가 열림 (화면 안내용)
  opensWeb: boolean;
  deleteAccount(): Promise<AccountDeletion>;
}

export type Repos = {
  account: AccountRepo;
  home: HomeRepo;
  myProfile: MyProfileRepo;
  inbox: InboxRepo;
  settings: NotificationSettingsRepo;
  archive: ArchiveRepo;
  cards: CardRepo;
  cardHelp: CardHelpRepo;
  questions: QuestionRepo;
  myQuestions: MyQuestionsRepo;
  logs: LogRepo;
  analysis: AnalysisRepo;
  publish: PublishRepo;
  publishDefault: PublishDefaultRepo;
  activities: ActivityRepo;
  pii: PiiRepo;
  profiles: ProfileRepo;
  recordAi: RecordAiRepo;
  qa: QaRepo;
  reports: ReportRepo;
};
