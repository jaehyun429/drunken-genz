import { describe, expect, it } from '@jest/globals';

import { deferredActivities, kstDate, kstWeek, recordedDays } from './week';

describe('이번 주 (한국 시간, 월요일 시작)', () => {
  it('UTC 일요일 밤 = 한국 월요일 → 새 주', () => {
    // 2027-01-03(일) 16:00 UTC = 01-04(월) 01:00 KST
    const w = kstWeek(Date.parse('2027-01-03T16:00:00Z'));
    expect(w.sinceDate).toBe('2027-01-04');
    expect(w.since).toBe('2027-01-03T15:00:00.000Z');
    expect(w.today).toBe('2027-01-04');
    expect(w.days[6]).toBe('2027-01-10');
  });

  it('일요일(한국)이면 그 주 월요일부터', () => {
    const w = kstWeek(Date.parse('2026-12-27T05:00:00Z')); // 12-27(일) 14:00 KST
    expect(w.sinceDate).toBe('2026-12-21');
    expect(w.days).toHaveLength(7);
  });

  it('한국 날짜', () => {
    expect(kstDate('2026-12-28T15:30:00Z')).toBe('2026-12-29');
  });

  const week = kstWeek(Date.parse('2026-12-29T03:00:00Z')); // 12-29(화) KST, 주 = 12-28 ~ 01-03
  const data = {
    experiences: [
      { id: 'a', activityName: '진행 중·회차 없음', status: 'in_progress', createdAt: '2026-11-01T00:00:00Z' },
      { id: 'b', activityName: '진행 중·회차 있음', status: 'in_progress', createdAt: '2026-11-01T00:00:00Z' },
      { id: 'c', activityName: '이번 주에 처음 씀', status: 'in_progress', createdAt: '2026-12-28T06:00:00.12345+00:00' },
      { id: 'd', activityName: '끝, 이번 주 저장', status: 'done', createdAt: '2026-12-28T16:00:00Z' },
    ],
    logs: [{ experienceId: 'b', logDate: '2026-12-31' }],
  };

  it('요일별 체크 — 저장한 날(한국 날짜)·회차 날짜', () => {
    // c: 12-28 월 · d: 12-29 화(KST) · b 회차: 12-31 목
    expect(recordedDays(week, data)).toEqual([true, true, false, true, false, false, false]);
  });

  it('미뤄둔 진행 중 활동 = 이번 주 회차 없고 이번 주에 처음 쓴 것도 아님', () => {
    expect(deferredActivities(week, data)).toEqual([{ id: 'a', activityName: '진행 중·회차 없음' }]);
  });
});
