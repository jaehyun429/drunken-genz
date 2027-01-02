import { describe, expect, it } from '@jest/globals';

import type { CardQa, MyExperienceBrief, Visibility } from '@/models';

import { profileQaRows, profileRecords } from './profileRecords';

const exp = (id: string, visibility: Visibility) => ({ id, activityName: `활동 ${id}`, visibility }) as MyExperienceBrief;
const qa = (id: string, createdAt: string) => ({ id, question: `질문 ${id}`, answer: null, createdAt }) as CardQa;
const all = [exp('a', 'anonymous'), exp('p1', 'profile'), exp('n', 'private'), ...Array.from({ length: 25 }, (_, i) => exp(`x${i}`, 'private')), exp('p2', 'profile')];

describe('내 프로필의 기록', () => {
  it('프로필 공개만, 20개 뒤에 있어도 찾음', () => {
    expect(profileRecords(all).map((e) => e.id)).toEqual(['p1', 'p2']);
  });

  it('Q&A 는 프로필 공개 기록 것만 — 익명 공개 기록의 Q&A 가 캐시에 있어도 안 나옴', () => {
    const cache: Record<string, CardQa[]> = { a: [qa('익명', '2027-01-02')], p1: [qa('1', '2026-12-01')], p2: [qa('2', '2026-12-31')] };
    expect(profileQaRows(all, (id) => cache[id]).map((r) => [r.id, r.experienceId])).toEqual([['2', 'p2'], ['1', 'p1']]);
    expect(profileQaRows(all, () => undefined)).toEqual([]);
  });
});
