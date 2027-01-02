// 닉네임 앱 쪽 검사 (P2-T3b). DB 와 같은 기준: 앞뒤 공백 뺀 2~10자 (12/22 POL-35)
import { describe, expect, it } from '@jest/globals';

import { NICKNAME_MAX, NICKNAME_MIN } from '@/constants/limits';

import { nicknameKey, nicknameProblem, normalizeNickname } from './nickname';

describe('닉네임', () => {
  it('앞뒤 공백은 빼고 센다', () => {
    expect(normalizeNickname('  하영  ')).toBe('하영');
    expect(nicknameProblem('  하영  ')).toBeNull();
    expect(nicknameProblem(' 하 ')).toMatchObject({ code: 'VALIDATION_FAILED', details: { field: 'nickname', length: 1 } });
  });

  it('저장할 값: 가운데 공백은 한 칸, 대소문자는 그대로, 자모로 나뉜 한글은 완성형', () => {
    expect(normalizeNickname(' Ha  Young ')).toBe('Ha Young');
    expect(normalizeNickname('하영'.normalize('NFD'))).toBe('하영');
  });

  it('띄어쓰기·대소문자만 다르면 같은 닉네임 (POL-35)', () => {
    for (const same of ['hayoung', 'Ha Young', ' HAYOUNG ', 'h a y o u n g']) expect(nicknameKey(same)).toBe('hayoung');
    expect(nicknameKey('하 영')).toBe(nicknameKey('하영'));
    expect(nicknameKey('하영1')).not.toBe(nicknameKey('하영'));
  });

  it('경계: 최소·최대', () => {
    expect(nicknameProblem('가'.repeat(NICKNAME_MIN))).toBeNull();
    expect(nicknameProblem('가'.repeat(NICKNAME_MAX))).toBeNull();
    expect(nicknameProblem('가'.repeat(NICKNAME_MAX + 1))?.code).toBe('VALIDATION_FAILED');
    expect(nicknameProblem('')?.code).toBe('VALIDATION_FAILED');
  });

  it('10자 — 12/22 변경 (11자는 앱이 먼저 막음)', () => {
    expect(nicknameProblem('가'.repeat(10))).toBeNull();
    expect(nicknameProblem('가'.repeat(11))?.details).toMatchObject({ reason: 'nickname_length' });
  });

  it('연락처 모양·중복은 앱이 안 막음 (DB 가 막고 AppError 로 옴)', () => {
    expect(nicknameProblem('0101234567')).toBeNull();
  });
});
