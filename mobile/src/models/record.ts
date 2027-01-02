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

// Q&A 쓰기 (소윤 #44~#46, 12/29 real). 유형 없음 (12/10)
export type QaAskInput = { experienceId: string; question: string };
// 작성자 답변의 👍 이유 (QA-03). 카드의 '도움이 됐어요'(= 담기, CardHelp*)와 다른 것
export type AnswerHelpfulInput = { chip: string; text: string | null };
export type QaCuriousState = { qaId: string; curiousCount: number; iCurious: boolean };

// 신고 대상 (ROUTING v0.3.24 /report?targetType=&targetId=). targetId: qa_* = qa id, card·user = 카드 id(익명이라 사람 id 를 모름), ai_question = 내 질문 id
// 서버는 아직 qa_* 둘만 받음 (B-29·B-30) — 지금 되는 대상은 repos.reports.targets 를 본다
export const QA_REPORT_TARGETS = ['qa_question', 'qa_answer'] as const;
export const REPORT_TARGET_TYPES = [...QA_REPORT_TARGETS, 'card', 'user', 'ai_question'] as const;
export type QaReportTarget = (typeof QA_REPORT_TARGETS)[number];
export type ReportTarget = (typeof REPORT_TARGET_TYPES)[number];
// 익명 질문자는 qa id 로 신고하고 서버가 사람을 찾음. block 이면 서로 안 보이고 내 카드에 질문 못 함
export type ReportInput = { targetType: ReportTarget; targetId: string; reason: string; note: string | null; block: boolean };
export type QaReportInput = ReportInput & { targetType: QaReportTarget };
export type ReportResult = { targetId: string; targetType: ReportTarget; blocked: boolean };
// 글 삭제 안내 (QA-05a). 누가 신고했는지는 없음
export type DeletedReport = { reportId: string; targetType: QaReportTarget; content: string; reason: string | null; strikes: number; restrictedUntil: string | null };
