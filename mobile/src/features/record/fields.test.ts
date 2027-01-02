// 기록 칸 검사 (P2-T5a): DB 제약과 같은 경계에서 막는지
import { describe, expect, it, jest } from '@jest/globals';

import {
  EMPTY_FIELDS,
  chipsFromText,
  chipsLostByGenre,
  normalizeMonth,
  oneLinerFromTemplate,
  periodLabel,
  readFields,
  situationFull,
  stepReady,
  toggleChip,
  toggleSituation,
  validateForSave,
  withGenre,
  type RecordFields,
} from './fields';
import { NO_SITUATION_CHIP } from '@/constants/choices';

const ok: RecordFields = {
  ...EMPTY_FIELDS,
  activityName: '대학 축제',
  genre: '행사 운영',
  role: '부스 운영',
  periodStart: '2026-03',
  periodEnd: '2026-06',
  didChips: ['현장 운영'],
  situationChips: ['혼잡'],
};
const fieldsWithProblem = (f: Partial<RecordFields>) => validateForSave({ ...ok, ...f }).map((p) => p.field);

describe('저장 전 검사', () => {
  it('한 일·상황까지 채우면 저장 가능, 빈 기록(끝난 활동)은 필수 7개가 남음', () => {
    expect(validateForSave(ok)).toEqual([]);
    expect(validateForSave(EMPTY_FIELDS).map((p) => p.field)).toEqual(['activityName', 'genre', 'role', 'periodStart', 'periodEnd', 'didChips', 'situationChips']);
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

  it('기간: YYYY-MM, 끝이 시작보다 앞이면 안 됨, 끝난 활동은 끝 달 필수·진행 중은 비워도 됨 (REC-03-②)', () => {
    expect(fieldsWithProblem({ periodStart: '2026-3' })).toContain('periodStart');
    expect(fieldsWithProblem({ periodStart: '2026-13' })).toContain('periodStart');
    expect(validateForSave({ ...ok, periodEnd: '2026-02' }).map((p) => p.reason)).toContain('끝나는 달이 시작보다 빨라요');
    expect(fieldsWithProblem({ periodEnd: '2026-03' })).toEqual([]);
    expect(fieldsWithProblem({ periodEnd: '' })).toContain('periodEnd');
    expect(fieldsWithProblem({ status: 'in_progress', periodEnd: '' })).toEqual([]);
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
  it('목록 밖 한 일 칩은 막음(직접 입력은 customChips 로), 상황은 직접 입력 됨, 다른 분야 상황 칩은 막음', () => {
    expect(fieldsWithProblem({ didChips: ['부스 운영'] })).toContain('didChips');
    expect(fieldsWithProblem({ didChips: ['기능 구현'] })).toContain('didChips'); // 개발·IT 칩을 행사 운영에
    expect(fieldsWithProblem({ situationChips: ['기한 압박'] })).toContain('situationChips'); // 개발·IT 의 목록 칩
    expect(fieldsWithProblem({ situationChips: ['혼잡', '직접 쓴 상황'] })).toEqual([]);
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

  it('직접 입력 한 일 (REC-04 + 직접 입력): 목록 칩과 합쳐 3개, 목록 칩 1개는 있어야 (DB), 길이', () => {
    expect(fieldsWithProblem({ didChips: ['현장 운영'], customChips: ['부스 꾸미기'] })).toEqual([]);
    expect(fieldsWithProblem({ didChips: ['현장 운영', '인원 배치'], customChips: ['a1', 'b2'] })).toContain('didChips');
    expect(validateForSave({ ...ok, didChips: [], customChips: ['부스 꾸미기'] }).map((p) => p.reason)).toContain('목록에서 1개 이상 골라야 저장돼요');
    expect(fieldsWithProblem({ customChips: ['가'.repeat(13)] })).toContain('customChips');
    expect(fieldsWithProblem({ customChips: ['가'.repeat(12)] })).toEqual([]);
    expect(fieldsWithProblem({ customChips: ['가'] })).toContain('customChips'); // 2~12자 (REC-04a-①)
    // 분야를 바꿔도 직접 입력 칩과 그 보강은 남음
    const f = withGenre({ ...ok, customChips: ['부스 꾸미기'], didNotes: { '부스 꾸미기': '풍선' } }, '개발·IT');
    expect(f.customChips).toEqual(['부스 꾸미기']);
    expect(f.didNotes).toEqual({ '부스 꾸미기': '풍선' });
  });

  it('분야를 바꾸면 빠질 칩 (확인 창용) — 직접 입력 상황은 안 빠짐', () => {
    const f: RecordFields = { ...ok, didChips: ['기획하기', '현장 운영'], situationChips: ['연락 차질', '직접 쓴 상황'] };
    expect(chipsLostByGenre(f, '개발·IT')).toEqual(['현장 운영', '연락 차질']);
    expect(withGenre(f, '개발·IT').situationChips).toEqual(['직접 쓴 상황']);
    expect(chipsLostByGenre(f, '행사 운영')).toEqual([]);
  });

  it('칩 누르기: 넣고 빼기, max 넘으면 안 들어감', () => {
    expect(toggleChip(['a'], 'b', 2)).toEqual(['a', 'b']);
    expect(toggleChip(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
    expect(toggleChip(['a', 'b'], 'a', 2)).toEqual(['b']);
  });
});

describe('상황 필수 (01/02 결정 5)', () => {
  const reason = (f: Partial<RecordFields>) => validateForSave({ ...ok, ...f }).find((p) => p.field === 'situationChips')?.reason;
  it('목록 칩 1개 이상, 직접 입력만으로는 안 됨. 기타 분야는 직접 입력으로 충족', () => {
    expect(reason({ situationChips: [] })).toBe('상황 1개 이상');
    expect(reason({ situationChips: ['직접 쓴 상황'] })).toBe('상황도 목록에서 1개 이상 골라야 저장돼요');
    const other = { genre: '기타' as const, didChips: ['기획하기'] };
    expect(reason({ ...other, situationChips: [] })).toBe('상황 1개 이상');
    expect(reason({ ...other, situationChips: ['직접 쓴 상황'] })).toBeUndefined();
  });

  it('"특별한 일 없었어요": 어느 분야든 이것만으로 충족, 다른 상황과 같이 못 고름', () => {
    expect(reason({ situationChips: [NO_SITUATION_CHIP] })).toBeUndefined();
    expect(reason({ genre: '기타', didChips: ['기획하기'], situationChips: [NO_SITUATION_CHIP] })).toBeUndefined();
    expect(reason({ situationChips: [NO_SITUATION_CHIP, '혼잡'] })).toContain('같이 고를 수 없어요');
    expect(toggleSituation(['혼잡', '직접 쓴 상황'], NO_SITUATION_CHIP)).toEqual([NO_SITUATION_CHIP]);
    expect(toggleSituation([NO_SITUATION_CHIP], '혼잡')).toEqual(['혼잡']);
    expect(toggleSituation([NO_SITUATION_CHIP], NO_SITUATION_CHIP)).toEqual([]);
    expect(situationFull(['혼잡', '인원 공백'], '예산 초과')).toBe(true);
    expect(situationFull(['혼잡', '인원 공백'], NO_SITUATION_CHIP)).toBe(false);
    expect(withGenre({ ...ok, situationChips: [NO_SITUATION_CHIP] }, '개발·IT').situationChips).toEqual([NO_SITUATION_CHIP]);
  });
});

describe('단계·기간·한 줄 (프로토타입 REC-01~07)', () => {
  it('다음 버튼: 1단계 활동명, 2단계 분야, 3단계 역할·기간, 4단계 한 일, 6단계 상황. 5·7단계는 늘 켜짐', () => {
    expect(stepReady('activity', EMPTY_FIELDS)).toBe(false);
    expect(stepReady('activity', { ...EMPTY_FIELDS, activityName: '과준위' })).toBe(true);
    expect(stepReady('genre', EMPTY_FIELDS)).toBe(false);
    expect(stepReady('genre', { ...EMPTY_FIELDS, genre: '행사 운영' })).toBe(true);
    expect(stepReady('role', { ...ok, periodEnd: '' })).toBe(false);
    expect(stepReady('role', { ...ok, status: 'in_progress', periodEnd: '' })).toBe(true);
    expect(stepReady('did', { ...ok, didChips: [], customChips: ['부스 꾸미기'] })).toBe(false);
    expect(stepReady('did', ok)).toBe(true);
    expect(stepReady('feelings', { ...ok, situationChips: [] })).toBe(false);
    expect(stepReady('feelings', ok)).toBe(true);
    expect(stepReady('conditions', EMPTY_FIELDS)).toBe(true);
    expect(stepReady('one-liner', EMPTY_FIELDS)).toBe(true);
  });

  it('달 입력: 2026.05·2026-5·2026/05 → 2026-05, 이상한 값은 그대로', () => {
    expect(normalizeMonth('2026.05')).toBe('2026-05');
    expect(normalizeMonth('2026-5')).toBe('2026-05');
    expect(normalizeMonth('2026/05')).toBe('2026-05');
    expect(normalizeMonth('2026.13')).toBe('2026.13');
    expect(normalizeMonth('2026.')).toBe('2026.');
  });

  it('기간 태그: 같은 해면 2026.05~06, 진행 중이면 2026.05~', () => {
    expect(periodLabel({ periodStart: '2026-05', periodEnd: '2026-06', status: 'done' })).toBe('2026.05~06');
    expect(periodLabel({ periodStart: '2025-11', periodEnd: '2026-02', status: 'done' })).toBe('2025.11~2026.02');
    expect(periodLabel({ periodStart: '2026-05', periodEnd: '', status: 'in_progress' })).toBe('2026.05~');
  });

  it('문장 틀: ~했지만 ~했어 + 감정 2개 → "힘들었지만 뿌듯했어", 감정이 모자라면 틀 그대로', () => {
    expect(oneLinerFromTemplate('~했지만 ~했어', { ...ok, emotionChips: ['힘들었다', '뿌듯했다'] })).toBe('힘들었지만 뿌듯했어');
    expect(oneLinerFromTemplate('~했지만 ~했어', { ...ok, emotionChips: ['좋았다'] })).toBe('~했지만 ~했어');
    expect(oneLinerFromTemplate('다음엔 ~해보고 싶어', ok)).toBe('다음엔 ~해보고 싶어');
  });
});

describe('수정 모드로 열기 (12/28)', () => {
  it('목록 밖 예전 자유 입력 한 일 칩은 직접 입력(customChips)으로 옮김 — 목록 칩이 없으면 "목록에서 1개 이상"', async () => {
    const { fieldsFromExperience } = jest.requireActual<typeof import('./fields')>('./fields');
    const fx = jest.requireActual<typeof import('@/api/__fixtures__/db')>('@/api/__fixtures__/db');
    const { toMyExperience } = jest.requireActual<typeof import('@/api/dbMappers')>('@/api/dbMappers');
    const e = toMyExperience({ ...fx.myExperienceRow, genre: '행사 운영', did_chips: ['부스운영', '기획하기'], situation_chips: ['혼잡'], period_end: '2026-06' });
    const f = fieldsFromExperience(e);
    expect(f.didChips).toEqual(['기획하기']);
    expect(f.customChips).toEqual(['부스운영']);
    expect(validateForSave(f)).toEqual([]);
    const only = fieldsFromExperience(toMyExperience({ ...fx.myExperienceRow, genre: '행사 운영', did_chips: ['부스운영'], period_end: '2026-06' }));
    expect(validateForSave(only).map((p) => p.reason)).toContain('목록에서 1개 이상 골라야 저장돼요');
  });
});
