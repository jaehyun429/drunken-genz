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

export type HelpfulReason = { chip: string; text: string | null };

export type CardQa = {
  id: string;
  type: string; // 조건 / 결정 이유 / 해본 소감 (글자 그대로)
  question: string;
  answer: string | null;
  status: OrUnknown<QaStatus>;
  answeredAt: string | null;
  isMine: boolean;
  helpfulReasons: HelpfulReason[];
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
};

// 질문에 붙는 남의 경험 + 왜 붙었는지 (reason 은 null 일 수 있음)
export type RelatedCard = { card: Card; reason: string | null };
