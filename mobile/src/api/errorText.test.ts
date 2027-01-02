// 화면에 보이는 에러 글자 — 배포 빌드에서는 내부 코드·원문이 안 보여야 함 (01/02)
import { afterEach, describe, expect, it } from '@jest/globals';

import { ERROR_MESSAGES } from '@/constants/errors';

import { AppError, errorText, withDevCode } from './AppError';

const g = globalThis as unknown as { __DEV__: boolean };
afterEach(() => {
  g.__DEV__ = true;
});

describe('errorText', () => {
  it('개발 빌드: 문구 + 코드, 모르는 에러는 원문', () => {
    expect(errorText(new AppError('NETWORK'))).toBe(`${ERROR_MESSAGES.NETWORK} (NETWORK)`);
    expect(errorText(new TypeError('x is undefined'))).toContain('x is undefined');
  });

  it('배포 빌드: 문구만', () => {
    g.__DEV__ = false;
    expect(errorText(new AppError('NETWORK'))).toBe(ERROR_MESSAGES.NETWORK);
    expect(errorText(new TypeError('x is undefined'))).toBe(ERROR_MESSAGES.UNKNOWN);
    expect(withDevCode('문구', 'NETWORK')).toBe('문구');
  });
});
