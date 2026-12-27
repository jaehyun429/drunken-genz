// 기록 칸 검사 (P2-T5a): DB 제약과 같은 경계에서 막는지
import { describe, expect, it } from '@jest/globals';

import { EMPTY_FIELDS, chipsFromText, readFields, toggleChip, validateForSave, withGenre, type RecordFields } from './fields';

const ok: RecordFields = {
  ...EMPTY_FIELDS,
  activityName: '대학 축제',
  genre: '행사 운영',
  role: '부스 운영',
  periodStart: '2026-03',
  didChips: ['현장 운영'],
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
    expect(fieldsWithProblem({ didNotes: { '현장 운영': '가'.repeat(81) } })).toContain('didNotes');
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
    expect(fieldsWithProblem({ didChips: ['기획하기', '기획하기', '현장 운영', '연락·섭외'] })).toEqual([]);
    expect(fieldsWithProblem({ didChips: ['기획하기', '현장 운영', '연락·섭외', '인원 배치'] })).toContain('didChips');
    expect(fieldsWithProblem({ situationChips: ['연락 차질', '혼잡', '인원 공백'] })).toContain('situationChips');
    expect(fieldsWithProblem({ emotionChips: ['좋았다', '힘들었다', '당황했다'] })).toContain('emotionChips');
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

describe('칩 목록 (T5a-2)', () => {
  it('목록 밖 칩은 막음 — 예전 자유 입력·다른 분야 칩. 기타 분야의 상황·감정은 직접 입력 됨', () => {
    expect(fieldsWithProblem({ didChips: ['부스 운영'] })).toContain('didChips');
    expect(fieldsWithProblem({ didChips: ['기능 구현'] })).toContain('didChips'); // 개발·IT 칩을 행사 운영에
    expect(fieldsWithProblem({ situationChips: ['기한 압박'] })).toContain('situationChips');
    expect(fieldsWithProblem({ genre: '기타', didChips: ['기획하기'], situationChips: ['직접 쓴 상황'] })).toEqual([]);
    expect(fieldsWithProblem({ emotionChips: ['좋았다', '직접 쓴 감정'] })).toEqual([]);
  });

  it('분야를 바꾸면 그 분야에 없는 칩·보강은 빠지고 공통 칩은 남음', () => {
    const before: RecordFields = {
      ...ok,
      didChips: ['기획하기', '현장 운영'],
      didNotes: { 기획하기: '일정표를 만들었다', '현장 운영': '줄을 바꿨다' },
      situationChips: ['혼잡'],
      situationNotes: { 혼잡: '입구가 막힘' },
    };
    const after = withGenre(before, '서비스·응대');
    expect(after.didChips).toEqual(['기획하기']);
    expect(after.didNotes).toEqual({ 기획하기: '일정표를 만들었다' });
    expect(after.situationChips).toEqual(['혼잡']); // 서비스·응대에도 '혼잡' 이 있음
    expect(withGenre(before, '기타').situationChips).toEqual([]); // 기타는 직접 입력만
    expect(withGenre(before, '행사 운영')).toBe(before); // 같은 분야면 그대로
  });

  it('칩 누르기: 넣고 빼기, max 넘으면 안 들어감', () => {
    expect(toggleChip(['a'], 'b', 2)).toEqual(['a', 'b']);
    expect(toggleChip(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
    expect(toggleChip(['a', 'b'], 'a', 2)).toEqual(['b']);
  });
});
