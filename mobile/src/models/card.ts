// 공개 카드 — 탐색 목록·카드 상세·관련 경험·검색에서 같은 모양 하나 (CLAUDE.md 7장 PublicCard)
import type { OrUnknown, Period } from './common';

export type OfficialActivity = {
  name: string;
  verified: boolean;
  // 흐리기로 숨기면 null (학교명)
  org: string | null;
  // 기수. 가리면 null
  period: number | null;
};

export type Card = {
  id: string; // experience_id
  // 아래 글자는 전부 가림·흐리기가 끝난 값
  activityName: string | null;
  genre: string | null;
  role: string | null;
  didChips: string[];
  oneLiner: string | null;
  official: OfficialActivity | null;
  publishedAt: string | null;
  acceptQuestions: boolean;
  qaCount: number;
  isMine: boolean;
  period: Period;
  // 하나라도 흐렸으면 true → "ⓘ 익명 보호를 위해 일부 정보는 넓게 표시돼요"
  blurred: boolean;
};

export const QA_STATUSES = ['waiting', 'answered', 'no_answer'] as const;
export type QaStatus = (typeof QA_STATUSES)[number];

// 작성자 답변에 남긴 👍 의 이유 (QA-03). 카드의 '도움이 됐어요'(= 담기)는 cardHelp.ts
export type AnswerHelpfulReason = { chip: string; text: string | null };

// #44 (12/27 소윤): 질문 유형(type) 빠짐. 익명 닉네임·나도 궁금해요·👍·답변 수정됨·작성일이 생김 (API 명세 2부 Q&A)
export type CardQa = {
  id: string;
  question: string;
  answer: string | null;
  // 내가 신고한 답변 → answer 는 null, "신고한 답변이에요"
  answerHidden: boolean;
  status: OrUnknown<QaStatus>;
  createdAt: string;
  answeredAt: string | null;
  answerEdited: boolean;
  // 질문자 익명 닉네임 (한 사람에게 고정)
  askerNickname: string;
  isMine: boolean;
  curiousCount: number;
  iCurious: boolean;
  iHelpful: boolean;
  // 👍 수는 모두에게, 이유는 카드 주인에게만 (helpfulReasons 는 주인일 때만 차 있음)
  helpfulCount: number;
  helpfulReasons: AnswerHelpfulReason[];
};

export type CardDetailBody = {
  situationChips: string[];
  situationNotes: Record<string, string>;
  emotionChips: string[];
  conditions: Record<string, unknown>;
  didNotes: Record<string, string>;
  flowSummary: string | null;
  status: string | null;
  type: string | null;
  period: Period;
  place: string | null;
};

export type Reaction = { experienceId: string; chip: string; note: string | null };

export type CardDetail = {
  card: Card;
  body: CardDetailBody;
  qa: CardQa[];
  // 내가 남긴 반응. 없으면 null (반응은 작성자에게 안 보임)
  myReaction: { chip: string; note: string | null } | null;
  // 내 카드일 때만: '도움이 됐어요' 받은 수 (#55, 작성자에게는 긍정 반응만 — EXP-02-⑥). 남의 카드면 null
  helpfulReactions: number | null;
};

// 질문에 붙는 남의 경험 + 왜 붙었는지 (reason 은 null 일 수 있음)
export type RelatedCard = { card: Card; reason: string | null };
