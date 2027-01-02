// AI 질문·분석 (재현). DB question 테이블 모델은 Supabase 타입이 오면 여기에 합친다 (P2-T1 Supabase 절반)
import type { OrUnknown } from './common';

export const QUESTION_TYPES = ['try_next', 'imagine', 'write_more'] as const;
// 모르는 값('unknown')이면 화면이 숨긴다 (API 명세 1.3)
export type QuestionType = (typeof QUESTION_TYPES)[number];

export type SavedQuestion = {
  id: string;
  experienceId: string | null;
  // 출처 경험이 지워진 뒤 "삭제된 기록: {활동명}"
  sourceActivityName: string | null;
  type: OrUnknown<QuestionType>;
  axis: string | null;
  text: string;
  source: string | null;
  memo: string | null;
  isDone: boolean;
  doneDismissed: boolean;
  linkedExperienceId: string | null;
  relatedNew: boolean;
  createdAt: string;
};

export type Evidence = { experienceId: string; activityName: string; logId: string | null; logDate: string | null };

export const PATTERN_FEEDBACKS = ['yes', 'edit', 'no', 'later'] as const;
export type PatternFeedback = (typeof PATTERN_FEEDBACKS)[number];
export const PATTERN_REASKS = ['more_evidence', 'repeated'] as const;
export type PatternReask = (typeof PATTERN_REASKS)[number];
// 선택 기준 문장 응답. '아니에요'는 응답이 아니라 새 문장 받기 (POST /analysis/criteria/retry)
export const CRITERIA_FEEDBACKS = ['yes', 'edit', 'later'] as const;
export type CriteriaFeedback = (typeof CRITERIA_FEEDBACKS)[number];

// 선택 기준 문장 (ANA-01-④, 12/28 서버 임시 기준). 문장이 없으면 private·public 둘 다 null
export type Criteria = {
  private: string | null; // 나만 보기용
  public: string | null; // 공개용 (내보내기에 쓰임)
  retryLeft: number; // 오늘 새 문장을 더 받을 수 있는 횟수
  feedback: OrUnknown<CriteriaFeedback> | null;
  editedPrivate: string | null; // 고친 문장 — 화면은 이걸 먼저
  editedPublic: string | null;
  reask: boolean; // '아직 모르겠어요' 뒤 근거가 늘었음 → 다시 물음
};

export type Pattern = {
  id: string;
  text: string;
  evidence: Evidence[];
  feedback: OrUnknown<PatternFeedback> | null;
  editedText: string | null;
  reask: OrUnknown<PatternReask> | null;
  reaskNewCount: number | null;
  // 피드백 응답(POST /analysis/feedback)에서만 옴. "아니에요"로 숨긴 패턴. 분석 응답에선 늘 false
  hidden: boolean;
};

export type Analysis = {
  // 기록 3개 미만이면 잠김
  locked: boolean;
  recordCount: number;
  patterns: Pattern[];
  criteria: Criteria;
  savedQuestions: SavedQuestion[];
  lastUpdated: string | null;
  hasNewRecords: boolean;
  reaskCount: number;
};

// 홈 분석 카드 미리보기 (HOME-01). DB 에 저장된 결과만 읽음 — POST /analysis 를 안 불러 Claude 도 안 불림
export type AnalysisPreview = {
  recordCount: number; // 지금 기록 수 = 경험 + 회차 기록
  locked: boolean; // 3개 미만
  analyzed: boolean; // 저장된 분석이 있음 (없으면 "분석 보러 가기"만)
  topPattern: string | null; // 근거 많은 순 첫 패턴 (고친 문장 먼저)
  reaskCount: number; // 다시 확인할 패턴 수
};

// 더 적어보기 답 저장
export type AnswerResult = { id: string; answeredAt: string };

// 질문 다시 만들기·다시 시도 → 준비 중 (question_batch 가 done 이 될 때까지)
export type BatchStarted = { batchId: string; status: OrUnknown<'pending'>; generation: number | null; note: string | null };

// ── 내 질문 목록 (Supabase 직접, P2-T6). question·question_batch 는 RLS 로 내 것만 ──
// 앱은 담기·메모 등만 바꿀 수 있고 본문(text·source·type)은 못 바꿈 (db/002 컬럼 권한)
export const BATCH_STATUSES = ['pending', 'done', 'failed'] as const;
export type BatchStatus = (typeof BATCH_STATUSES)[number];
// connection = "다시 시도" 가능 (retry) / model = 안내만 (db/001)
export const BATCH_FAILURE_REASONS = ['connection', 'model'] as const;
export type BatchFailureReason = (typeof BATCH_FAILURE_REASONS)[number];

export type QuestionBatch = {
  id: string;
  generation: number;
  status: OrUnknown<BatchStatus>;
  failureReason: OrUnknown<BatchFailureReason> | null;
  // 새로 만들 질문이 없었음 → 지운 것도 없음 ("새로 만들 질문이 없어요")
  noNew: boolean;
  createdAt: string;
  finishedAt: string | null;
};

export type MyQuestion = {
  id: string;
  experienceId: string | null;
  type: OrUnknown<QuestionType>;
  axis: string | null;
  text: string;
  source: string;
  generation: number;
  saved: boolean;
  memo: string | null;
  // 더 적어보기 답
  answer: string | null;
  // 해봤어요 ✓ — 이어 둔 내 기록 (EXP-01b)
  linkedExperienceId: string | null;
  // 해봤어요 답 (EXP-01b-2-③, db/011 done_answer 1~80자). 옛 데이터는 memo 의 [해봤어요] 줄 → features/explore/memo.ts questionMemo 로 읽음
  doneAnswer: string | null;
  // 관련 경험이 생기면 알림 (EXP-01c)
  notifyOnRelated: boolean;
  // 출처 기록의 활동명 (기록이 지워져도 남음)
  sourceActivityName: string;
  createdAt: string;
};

// 앱이 바꿀 수 있는 질문 칸만 (db/002 grant update: saved, memo, linked_experience_id, done_dismissed, notify_on_related, related_new · db/011 done_answer)
export type QuestionPatch = Partial<Pick<MyQuestion, 'saved' | 'memo' | 'linkedExperienceId' | 'doneAnswer' | 'notifyOnRelated'>>;

// 한 경험의 질문 화면에 필요한 것 전부. 상태는 features/question/state.ts 가 이걸로 정한다
export type ExperienceQuestions = {
  experienceCreatedAt: string;
  // 가장 최근 생성 (없으면 null = 서버가 아직 batch 를 안 만듦)
  batch: QuestionBatch | null;
  // 지금 남아 있는 질문 전부 (서버가 새 생성이 done 될 때 담지 않고 답 안 한 것을 지움)
  questions: MyQuestion[];
};
