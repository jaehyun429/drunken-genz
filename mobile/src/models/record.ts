// 기록 AI·Q&A·신고 (소윤, 서버 미구현 → mock). 손으로 쓴 타입 src/api/manual-types.ts

// 정리 확인 POST /summarize — 글에서 뽑은 칩을 미리 체크해 둠. 실패(5초 초과)면 AI_UNAVAILABLE → 건너뜀
export type SummarizeSuggestion = {
  suggestedChips: { did: string[]; situation: string[]; emotion: string[] };
  alreadySelected: string[];
  // TODO(기획): follow_up 답을 어디에 저장하는지 미정 (API 명세 2부)
  followUp: string[];
};

// 흐름 요약 POST /flow-summary — 회차가 2개 넘으면 한 문단, 아니면 null
export type FlowSummary = { summary: string | null; logCount: number };

// Q&A 쓰기 (응답 모양은 명세에 없음 → void, TODO(소윤))
export type QaAskInput = { experienceId: string; type: string; question: string };
export type HelpfulInput = { chip: string; text: string | null };

export const REPORT_TARGETS = ['experience', 'qa', 'user'] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];
// 익명 질문자는 qa id 로 신고하고 서버가 사람을 찾음. block 이면 서로 안 보임
export type ReportInput = { targetType: ReportTarget; targetId: string; reason: string; note: string | null; block: boolean };
