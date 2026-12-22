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
  criteria: { private: string | null; public: string | null };
  savedQuestions: SavedQuestion[];
  lastUpdated: string | null;
  hasNewRecords: boolean;
  reaskCount: number;
};

// 더 적어보기 답 저장
export type AnswerResult = { id: string; answeredAt: string };

// 질문 다시 만들기·다시 시도 → 준비 중 (question_batch 가 done 이 될 때까지)
export type BatchStarted = { batchId: string; status: OrUnknown<'pending'>; generation: number | null; note: string | null };
