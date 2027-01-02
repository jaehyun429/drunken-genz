// 회차 기록 검사 (결정표 2)
import { describe, expect, it } from '@jest/globals';

import { NO_SITUATION_CHIP } from '@/constants/choices';
import type { ExperienceLogInput } from '@/models';

import { logProblems } from './logFields';

const ok: ExperienceLogInput = { logDate: '2027-01-02', didChips: ['현장 운영'], customChips: [], situationChips: ['혼잡'], emotionChips: [], oneLiner: '' };
const check = (f: Partial<ExperienceLogInput>, genre: '행사 운영' | '기타' = '행사 운영') => logProblems({ ...ok, ...f }, genre);

describe('회차 검사', () => {
  it('한 일·상황만 있으면 됨 (감정·한 줄은 선택)', () => {
    expect(check({})).toEqual([]);
    expect(check({ situationChips: [NO_SITUATION_CHIP] })).toEqual([]);
    expect(check({ emotionChips: ['좋았다', '힘들었다'], oneLiner: '가'.repeat(100) })).toEqual([]);
  });

  it('빠지거나 넘치면 막음', () => {
    expect(check({ didChips: [], situationChips: [] })).toEqual(['주로 한 일 1개 이상', '상황 1개 이상']);
    expect(check({ didChips: [], customChips: ['부스 꾸미기'] })).toEqual(['목록에서 1개 이상 골라야 저장돼요']);
    expect(check({ emotionChips: ['좋았다', '힘들었다', '당황했다'] })).toEqual(['감정 2개까지']);
    expect(check({ oneLiner: '가'.repeat(101) })).toEqual(['한 줄 100자 이하']);
    expect(check({ logDate: '1/2' })).toHaveLength(1);
  });

  it('기타 분야 상황은 직접 입력으로 충족', () => {
    expect(check({ didChips: ['기획하기'], situationChips: ['갑자기 비'] }, '기타')).toEqual([]);
  });
});
