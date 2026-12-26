// 닉네임 앱 쪽 검사 (P2-T3b). DB 와 같은 기준: 앞뒤 공백 뺀 2~12자
import { describe, expect, it } from '@jest/globals';

import { NICKNAME_MAX, NICKNAME_MIN } from '@/constants/limits';

import { nicknameProblem, normalizeNickname } from './nickname';

describe('닉네임', () => {
  it('앞뒤 공백은 빼고 센다', () => {
    expect(normalizeNickname('  하영  ')).toBe('하영');
    expect(nicknameProblem('  하영  ')).toBeNull();
    expect(nicknameProblem(' 하 ')).toMatchObject({ code: 'VALIDATION_FAILED', details: { field: 'nickname', length: 1 } });
  });

  it('경계: 최소·최대', () => {
    expect(nicknameProblem('가'.repeat(NICKNAME_MIN))).toBeNull();
    expect(nicknameProblem('가'.repeat(NICKNAME_MAX))).toBeNull();
    expect(nicknameProblem('가'.repeat(NICKNAME_MAX + 1))?.code).toBe('VALIDATION_FAILED');
    expect(nicknameProblem('')?.code).toBe('VALIDATION_FAILED');
  });

  it('연락처 모양은 앱이 안 막음 (DB 제약이 막고 AppError 로 옴)', () => {
    expect(nicknameProblem('01012345678')).toBeNull();
  });
});
