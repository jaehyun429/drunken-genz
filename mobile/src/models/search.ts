// 찾아보기 검색 GET /search (EXP-03a, 소윤 #31 · 재현 #58 suggestions). 응답 모양은 자동 생성 타입 (app-types)
import type { Card, QaStatus } from './card';
import type { OrUnknown } from './common';

// 걸린 곳. start~end 는 유니코드 글자 단위 → 화면은 Array.from(text) 로 잘라 굵게
export type Match = { field: string; key: string | null; text: string; start: number; end: number };

export type SearchActivity = {
  id: string;
  name: string;
  organizer: string | null;
  genre: string | null;
  type: string | null;
  // 공개 기록 5개 미만이면 null → "경험이 아직 적어요"
  experienceCount: number | null;
  matches: Match[];
};

export type SearchContent = { card: Card; matches: Match[] };

export type SearchQa = {
  id: string;
  experienceId: string;
  activityName: string | null;
  question: string;
  answer: string | null;
  status: OrUnknown<QaStatus>;
  isMine: boolean;
  matches: Match[];
};

export type SearchGroup<T> = { items: T[]; total: number; nextCursor: string | null };

// group 을 하나만 고르면 나머지 묶음은 null
export type SearchResult = {
  activities: SearchGroup<SearchActivity> | null;
  content: SearchGroup<SearchContent> | null;
  qa: SearchGroup<SearchQa> | null;
  // 결과가 하나도 없을 때 '혹시 이 활동인가요?' — 글자가 비슷한 공식 활동 최대 3개 (EXP-03b-②, #58)
  suggestions: SearchActivity[];
};

// 분야로 둘러보기 (EXP-03-⑥, GET /activities/by-genre #58). 공개 경험 많은 순
export type GenreActivity = { id: string; name: string; organizer: string | null; genre: string | null; type: string | null; experienceCount: number | null };
