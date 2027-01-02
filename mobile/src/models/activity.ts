// 활동 페이지 (ACT-01 · 01a, 재현 #55 GET /activities/{id}/page). 응답 모양은 자동 생성 타입 (app-types)
import type { Card, QaStatus } from './card';
import type { OrUnknown } from './common';
import type { GenreActivity } from './search';

// 활동 단위 Q&A (나도 궁금해요 많은 순). 질문자는 익명 닉네임만
export type ActivityQa = {
  id: string;
  experienceId: string;
  question: string;
  answer: string | null;
  answerHidden: boolean; // 내가 신고한 답변
  status: OrUnknown<QaStatus>;
  askerNickname: string;
  curiousCount: number;
  helpfulCount: number;
};

export type Paged<T> = { items: T[]; total: number; nextCursor: string | null };

export type ActivityPage = {
  activity: GenreActivity;
  // 같은 활동 공개 기록이 기준 미만 → 후기·Q&A 없이 '아직 이 활동의 경험이 적어요' + 비슷한 활동 (ACT-01a)
  few: boolean;
  saved: boolean;
  notify: boolean; // 담을 때 '경험이 생기면 알려드릴까요?' 좋아요
  reviews: Paged<Card> | null;
  qa: Paged<ActivityQa> | null;
  similar: GenreActivity[];
};

export type ActivitySaveState = { activityId: string; saved: boolean; notify: boolean };

// 보관소 '담은 활동' (GET /activities/saved, 재현 #55). 최근에 담은 순
export type SavedActivity = GenreActivity & { notify: boolean; savedAt: string };
