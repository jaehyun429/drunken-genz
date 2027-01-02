// 카드의 '도움이 됐어요' = 담기 (POL-36, 01/01 기획 23장) 와 그것이 모이는 곳 (ARC-03 도움이 된 경험, VAL-01 내 경험이 닿은 곳)
// Q&A 작성자 답변의 👍(AnswerHelpful*, QA-03)와 다른 것 — 그쪽은 담기지 않는다
import type { Card } from './card';
import type { Page } from './common';

// 카드에 남긴 이유 (QA-03a, 건너뛸 수 있음)
export type CardHelpReason = { chip: string; text: string | null };

// 도움이 된 경험 목록 한 줄 (ARC-03)
export type HelpedCard = { card: Card; helpedAt: string; reason: CardHelpReason | null };

// 내 카드에 남겨진 이유 한 줄. 누가 남겼는지는 없음
export type ReachReason = CardHelpReason & { id: string; experienceId: string; activityName: string; createdAt: string };

export type Reach = {
  // '도움이 됐어요'를 누른 사람 수 = 담은 수 (담긴 횟수는 따로 세지 않음)
  helpedCount: number;
  questionCount: number;
  // 최근 순
  reasons: Page<ReachReason>;
  // 자주 언급된 점 — 이유가 REACH_FREQUENT_MIN 개 이상일 때만 (VAL-01-④). 아니면 빈 목록
  frequent: string[];
};
