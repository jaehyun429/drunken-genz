// 기록 단계 순수 규칙 (12/29 로직·모양 분리 때 RecordStubs 에서 옮김 — 동작 그대로인지)
import { describe, expect, it } from '@jest/globals';

import { EMPTY_FIELDS } from './fields';
import { hasTyped, readOfficialPick, stepHref, uniqueSteps, wantsSummarize } from './step';

describe('기록 단계 규칙', () => {
  it('주소: /record/{step}, 수정 모드면 editId', () => {
    expect(stepHref('did')).toEqual({ pathname: '/record/did', params: {} });
    expect(stepHref('role', 'e1')).toEqual({ pathname: '/record/role', params: { editId: 'e1' } });
  });

  it('단계마다 첫 문제 하나만', () => {
    const ps = [{ step: 'activity' as const, n: 1 }, { step: 'activity' as const, n: 2 }, { step: 'did' as const, n: 3 }];
    expect(uniqueSteps(ps).map((p) => p.n)).toEqual([1, 3]);
  });

  it('손대기 전엔 안내 안 띄움 (1·3단계만 봄)', () => {
    expect(hasTyped('activity', EMPTY_FIELDS)).toBe(false);
    expect(hasTyped('activity', { ...EMPTY_FIELDS, activityName: '가' })).toBe(true);
    expect(hasTyped('role', { ...EMPTY_FIELDS, periodStart: '2026-01' })).toBe(true);
    expect(hasTyped('genre', { ...EMPTY_FIELDS, activityName: '가' })).toBe(false);
  });

  it('공식 활동 고른 값 읽기 (모양이 다르면 null)', () => {
    expect(readOfficialPick({ name: '멋사', genre: '개발·IT', type: 7 })).toEqual({ name: '멋사', genre: '개발·IT', type: null });
    expect(readOfficialPick('멋사')).toBeNull();
    expect(readOfficialPick({ genre: 'x' })).toBeNull();
  });

  it('한 줄·보강을 썼으면 정리 확인으로', () => {
    expect(wantsSummarize(EMPTY_FIELDS)).toBe(false);
    expect(wantsSummarize({ ...EMPTY_FIELDS, oneLiner: ' 한 줄 ' })).toBe(true);
    expect(wantsSummarize({ ...EMPTY_FIELDS, didNotes: { 칩: '  ' } })).toBe(false);
    expect(wantsSummarize({ ...EMPTY_FIELDS, didNotes: { 칩: '보강' } })).toBe(true);
  });
});
