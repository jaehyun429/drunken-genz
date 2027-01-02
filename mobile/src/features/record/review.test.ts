// 정리 확인(REC-08)·회차(REC-09) 계산
import { describe, expect, it } from '@jest/globals';

import type { ExperienceLog } from '@/models';

import { EMPTY_FIELDS, type RecordFields } from './fields';
import { chipsChanged, logTitle, reviewGroups, todayString, toggleReviewChip } from './review';

const f: RecordFields = { ...EMPTY_FIELDS, genre: '행사 운영', didChips: ['일정 조율', '연락·섭외'], customChips: ['부스 꾸미기'], conditions: { scale: ['6~15명'] }, situationChips: ['연락 차질'], emotionChips: ['힘들었다'] };

describe('정리 확인 칩', () => {
  it('목록 순서 그대로 고른 것만 켜짐, 직접 입력 칩은 맨 앞 — 눌러도 자리 안 바뀜', () => {
    const did = reviewGroups(f).find((g) => g.key === 'did')!;
    expect(did.chips[0]).toEqual({ label: '부스 꾸미기', selected: true });
    expect(did.chips.find((c) => c.label === '일정 조율')).toEqual({ label: '일정 조율', selected: true });
    expect(did.chips.find((c) => c.label === '현장 운영')).toEqual({ label: '현장 운영', selected: false });
    const after = reviewGroups(toggleReviewChip(f, 'did', '연락·섭외').fields).find((g) => g.key === 'did')!;
    expect(after.chips.map((c) => c.label)).toEqual(did.chips.map((c) => c.label));
  });

  it('눌러서 끄고 켜기, 한 일 3개·감정 2개 넘으면 안 됨, 조건은 여러 개', () => {
    expect(toggleReviewChip(f, 'did', '현장 운영').ok).toBe(false); // 이미 3개
    const off = toggleReviewChip(f, 'did', '부스 꾸미기').fields;
    expect(off.customChips).toEqual([]);
    expect(toggleReviewChip(off, 'did', '현장 운영').fields.didChips).toEqual(['일정 조율', '연락·섭외', '현장 운영']);
    const two = toggleReviewChip(f, 'emotion', '뿌듯했다').fields;
    expect(toggleReviewChip(two, 'emotion', '좋았다').ok).toBe(false);
    expect(toggleReviewChip(f, 'scale', '혼자').fields.conditions.scale).toEqual(['6~15명', '혼자']);
    // 상황: '특별한 일 없었어요'는 바꿔치기 (01/02)
    expect(toggleReviewChip(f, 'situation', '특별한 일 없었어요').fields.situationChips).toEqual(['특별한 일 없었어요']);
    expect(chipsChanged(f, off)).toBe(true);
    expect(chipsChanged(f, { ...f })).toBe(false);
  });
});

describe('회차', () => {
  const log = (id: string, logDate: string): ExperienceLog => ({ id, experienceId: 'e', logDate, didChips: [], situationChips: [], emotionChips: [], oneLiner: null, createdAt: '' });
  it('첫 회차 주를 1주차로, 날짜 MM/DD', () => {
    const logs = [log('a', '2026-10-10'), log('b', '2026-10-17'), log('c', '2026-10-24')];
    expect(logs.map((l) => logTitle(l, logs))).toEqual(['1주차 · 10/10', '2주차 · 10/17', '3주차 · 10/24']);
  });
  it('오늘', () => {
    expect(todayString(new Date(2026, 11, 28))).toBe('2026-12-28');
  });
});
