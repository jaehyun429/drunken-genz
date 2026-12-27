// 기록 칸 검사 (P2-T5a): DB 제약과 같은 경계에서 막는지
import { describe, expect, it } from '@jest/globals';

import { EMPTY_FIELDS, chipsFromText, readFields, validateForSave, type RecordFields } from './fields';

const ok: RecordFields = {
  ...EMPTY_FIELDS,
  activityName: '대학 축제',
  genre: '행사 운영',
  role: '부스 운영',
  periodStart: '2026-03',
  didChips: ['부스 운영'],
};
const fieldsWithProblem = (f: Partial<RecordFields>) => validateForSave({ ...ok, ...f }).map((p) => p.field);

describe('저장 전 검사', () => {
  it('4단계까지 채우면 저장 가능, 빈 기록은 필수 5개가 남음', () => {
    expect(validateForSave(ok)).toEqual([]);
    expect(validateForSave(EMPTY_FIELDS).map((p) => p.field)).toEqual(['activityName', 'genre', 'role', 'periodStart', 'didChips']);
  });

  it('글자 수 경계 (DB char_length 와 같게, 앞뒤 공백 뺀 글자)', () => {
    expect(fieldsWithProblem({ activityName: '가' })).toContain('activityName');
    expect(fieldsWithProblem({ activityName: '가'.repeat(40) })).toEqual([]);
    expect(fieldsWithProblem({ activityName: '가'.repeat(41) })).toContain('activityName');
    expect(fieldsWithProblem({ activityName: '  가  ' })).toContain('activityName');
    expect(fieldsWithProblem({ role: '가'.repeat(20) })).toEqual([]);
    expect(fieldsWithProblem({ role: '가'.repeat(21) })).toContain('role');
    expect(fieldsWithProblem({ place: '가'.repeat(31) })).toContain('place');
    expect(fieldsWithProblem({ oneLiner: '가'.repeat(100) })).toEqual([]);
    expect(fieldsWithProblem({ oneLiner: '가'.repeat(101) })).toContain('oneLiner');
    expect(fieldsWithProblem({ didNotes: { 부스운영: '가'.repeat(81) } })).toContain('didNotes');
  });

  it('기간: YYYY-MM, 끝이 시작보다 앞이면 안 됨, 끝은 비워도 됨', () => {
    expect(fieldsWithProblem({ periodStart: '2026-3' })).toContain('periodStart');
    expect(fieldsWithProblem({ periodStart: '2026-13' })).toContain('periodStart');
    expect(fieldsWithProblem({ periodEnd: '2026-02' })).toContain('periodEnd');
    expect(fieldsWithProblem({ periodEnd: '2026-03' })).toEqual([]);
    expect(fieldsWithProblem({ periodEnd: '' })).toEqual([]);
  });

  it('칩 개수: 주로 한 일 1~3 (빈 칩·같은 칩은 안 셈), 상황·감정 2개까지, 기수 1~99', () => {
    expect(fieldsWithProblem({ didChips: [' ', ''] })).toContain('didChips');
    expect(fieldsWithProblem({ didChips: ['a', 'a', 'b', 'c'] })).toEqual([]);
    expect(fieldsWithProblem({ didChips: ['a', 'b', 'c', 'd'] })).toContain('didChips');
    expect(fieldsWithProblem({ situationChips: ['a', 'b', 'c'] })).toContain('situationChips');
    expect(fieldsWithProblem({ emotionChips: ['a', 'b', 'c'] })).toContain('emotionChips');
    expect(fieldsWithProblem({ officialPeriod: 0 })).toContain('officialPeriod');
    expect(fieldsWithProblem({ officialPeriod: 99 })).toEqual([]);
  });
});

describe('draft → 칸', () => {
  it('예전 뼈대의 "가짜 입력" 글자 같은 모양 다른 값은 빈 칸으로', () => {
    expect(readFields({ activity: '입력 10:00', genre: '없는 분야', didChips: 'a,b' })).toEqual(EMPTY_FIELDS);
  });

  it('쉼표 칩', () => {
    expect(chipsFromText(' 부스 운영, ,일정 관리 ,')).toEqual(['부스 운영', '일정 관리']);
  });
});
