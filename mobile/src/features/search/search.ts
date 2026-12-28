// 찾아보기(EXP-03) 순수 함수 — 최근 검색어·내 기록 칩·담은 질문 검색어·결과 묶음
import { SEARCH_MAX_CHARS, SEARCH_MIN_CHARS, SEARCH_RECENT_MAX, SEARCH_SEED_MAX } from '@/constants/limits';
import type { MyExperience, MyQuestion, SearchResult } from '@/models';

export type SearchGroupKey = 'all' | 'activities' | 'content' | 'qa';
export const SEARCH_GROUPS: { key: SearchGroupKey; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'activities', label: '공식 활동' },
  { key: 'content', label: '역할·한 일' },
  { key: 'qa', label: 'Q&A' },
];
export const toGroupKey = (v: string | undefined): SearchGroupKey => (SEARCH_GROUPS.some((g) => g.key === v) ? (v as SearchGroupKey) : 'all');

// 서버와 같게 띄어쓰기 빼고 센다 (server constants SEARCH_QUERY_MIN_CHARS)
export const searchable = (q: string) => {
  const n = q.replace(/\s/g, '').length;
  return n >= SEARCH_MIN_CHARS && q.trim().length <= SEARCH_MAX_CHARS;
};

// 최근 검색어: 맨 앞에, 같은 말은 하나만, 최대 10개 (EXP-03-③, 폰에만)
export function addRecent(list: string[], q: string): string[] {
  const t = q.trim();
  if (!t) return list;
  return [t, ...list.filter((x) => x !== t)].slice(0, SEARCH_RECENT_MAX);
}

// 내 기록에서 찾아보기 (EXP-03-④): 최근 기록부터 활동·분야·한 일·역할, 같은 말은 한 번
export function seedsFrom(experiences: MyExperience[]): string[] {
  const out: string[] = [];
  for (const e of experiences) {
    for (const w of [e.activityName, e.genre, ...e.didChips, e.role]) {
      const t = (w ?? '').trim();
      if (t && !out.includes(t)) out.push(t);
      if (out.length >= SEARCH_SEED_MAX) return out;
    }
  }
  return out;
}

// 담은 질문으로 찾기 (EXP-03-⑤): "질문이 바꾼 변수" — 서버가 남긴 axis 가 있으면 그것, 없으면 출처 활동명
// TODO(기획): 변수를 어떻게 뽑을지 명세에 없음. axis 는 비어 있는 질문이 많음
export const questionSearchTerm = (q: MyQuestion) => (q.axis?.trim() || q.sourceActivityName).slice(0, SEARCH_MAX_CHARS);

export function isEmptyResult(r: SearchResult): boolean {
  return !r.activities?.items.length && !r.content?.items.length && !r.qa?.items.length;
}

// 공식 활동 행의 경험 수 (EXP-03a-②): 5개 미만이면 서버가 null
export const experienceCountLabel = (n: number | null) => (n == null ? '경험이 아직 적어요' : `경험 ${n}개`);
