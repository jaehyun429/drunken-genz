import { describe, expect, it } from '@jest/globals';

import { toReminder, toReminders, withReminder } from '@/api/dbMappers';

import { defaultReminder, kstDayTime, normalizeTime, reminderLabel, reminderProblem, reminderRowLabel, timeLabel, toggleDay } from './reminder';

describe('리마인드 순수 함수', () => {
  it('한국 시간으로 요일·시각 — 폰 시간대와 무관', () => {
    // 2026-12-28(월) 15:30 UTC = 12-29(화) 00:30 KST
    expect(kstDayTime('2026-12-28T15:30:00Z')).toEqual({ day: 2, time: '00:30' });
    expect(kstDayTime('2026-12-28T12:05:00+00:00')).toEqual({ day: 1, time: '21:05' });
  });

  it('기본값 = 처음 기록한 요일·시각', () => {
    expect(defaultReminder('2026-12-27T12:00:00.123456+00:00')).toEqual({ days: [0], time: '21:00' });
  });

  it('시간 입력 다듬기', () => {
    expect(normalizeTime('21:00')).toBe('21:00');
    expect(normalizeTime('9:05')).toBe('09:05');
    expect(normalizeTime('0905')).toBe('09:05');
    expect(normalizeTime('24:00')).toBeNull();
    expect(normalizeTime('9시')).toBeNull();
  });

  it('요일 켜고 끄기·검사·글자', () => {
    expect(toggleDay([1], 3)).toEqual([1, 3]);
    expect(toggleDay([1, 3], 1)).toEqual([3]);
    expect(reminderProblem([], '21:00')).toMatch('요일');
    expect(reminderProblem([1], '9')).toMatch('시간');
    expect(reminderProblem([1], '21:00')).toBeNull();
    expect(reminderLabel({ days: [0, 1, 3], time: '21:00' })).toBe('매주 월·수·일 오후 9:00');
    expect(reminderLabel({ days: [0, 1, 2, 3, 4, 5, 6], time: '08:00' })).toBe('매일 오전 8:00');
  });
});

describe('오전·오후 표시 (시안 NOTI-02)', () => {
  it('자정·정오 경계', () => {
    expect(['00:00', '00:30', '09:05', '11:59', '12:00', '13:00', '21:00', '23:59'].map(timeLabel)).toEqual([
      '오전 12:00', '오전 12:30', '오전 9:05', '오전 11:59', '오후 12:00', '오후 1:00', '오후 9:00', '오후 11:59',
    ]);
  });
  it('활동별 줄', () => {
    expect(reminderRowLabel({ days: [4], time: '21:00' })).toBe('목 오후 9:00');
    expect(reminderRowLabel({ days: [0, 1], time: '08:00' })).toBe('월·일 오전 8:00');
    expect(reminderRowLabel({ days: [0, 1, 2, 3, 4, 5, 6], time: '08:00' })).toBe('매일 오전 8:00');
    expect(reminderRowLabel(null)).toBe('끔');
  });
});

describe('reminders jsonb', () => {
  it('모양이 다른 키는 빼고, 7 은 일요일', () => {
    expect(toReminder({ days: [7, 1, 1], time: '21:00:00' })).toEqual({ days: [0, 1], time: '21:00' });
    expect(toReminder({ days: [], time: '21:00' })).toBeNull();
    expect(toReminder({ days: [1], time: '25:00' })).toBeNull();
    expect(toReminders({ a: { days: [1], time: '21:00' }, b: 'x' })).toEqual({ a: { days: [1], time: '21:00' } });
  });

  it('한 활동만 넣고 빼며 다른 키는 그대로', () => {
    const raw = { other: { days: [9], weird: true }, a: { days: [1], time: '21:00' } };
    expect(withReminder(raw, 'b', { days: [3, 1], time: '08:00' })).toEqual({ ...raw, b: { days: [1, 3], time: '08:00' } });
    expect(withReminder(raw, 'a', null)).toEqual({ other: raw.other });
    expect(withReminder(null, 'a', null)).toEqual({});
  });
});
