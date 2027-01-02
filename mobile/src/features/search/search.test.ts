import { describe, expect, it } from '@jest/globals';

import { toSearchResult } from '@/api/mappers';
import * as fx from '@/api/__fixtures__/server';
import type { MyExperience, MyQuestion } from '@/models';

import { addRecent, experienceCountLabel, isEmptyResult, questionSearchTerm, searchable, seedsFrom, toGroupKey } from './search';

describe('찾아보기 (EXP-03)', () => {
  it('2글자부터 (띄어쓰기 빼고), 모르는 group 은 전체', () => {
    expect(searchable('가 ')).toBe(false);
    expect(searchable('가 나')).toBe(true);
    expect(toGroupKey('qa')).toBe('qa');
    expect(toGroupKey('nope')).toBe('all');
  });

  it('최근 검색어: 맨 앞, 중복 없음, 10개까지', () => {
    expect(addRecent(['b', 'a'], 'a')).toEqual(['a', 'b']);
    expect(addRecent(Array.from({ length: 10 }, (_, i) => `${i}`), 'new')).toHaveLength(10);
    expect(addRecent(['a'], '  ')).toEqual(['a']);
  });

  it('내 기록 칩: 활동·분야·한 일·역할, 같은 말 한 번', () => {
    const e = { activityName: '축제', genre: '행사 운영', didChips: ['부스 운영', '행사 운영'], role: '스태프' } as MyExperience;
    expect(seedsFrom([e])).toEqual(['축제', '행사 운영', '부스 운영', '스태프']);
  });

  it('담은 질문 검색어: axis 먼저, 없으면 출처 활동명', () => {
    expect(questionSearchTerm({ axis: '역할', sourceActivityName: '축제' } as MyQuestion)).toBe('역할');
    expect(questionSearchTerm({ axis: null, sourceActivityName: '축제' } as MyQuestion)).toBe('축제');
  });

  it('결과 없음 판단, 경험 수 5개 미만 글자, suggestions 매핑', () => {
    const none = { items: [], total: 0, next_cursor: null };
    const r = toSearchResult({ activities: none, content: none, qa: none, suggestions: [fx.searchAll.activities.items[0]] });
    expect(isEmptyResult(r)).toBe(true);
    expect(r.suggestions[0].name).toBe(fx.searchAll.activities.items[0].name);
    expect(isEmptyResult(toSearchResult(fx.searchAll))).toBe(false);
    expect(experienceCountLabel(null)).toBe('경험이 아직 적어요');
  });
});
