import { describe, expect, it } from '@jest/globals';

import { hasContent, isDraftExpired } from './draft';

const DAY = 864e5;

describe('draft 보관 기간 (7일)', () => {
  it('7일까지는 남고 넘으면 만료', () => {
    const now = 100 * DAY;
    expect(isDraftExpired({ savedAt: now - 7 * DAY }, now)).toBe(false);
    expect(isDraftExpired({ savedAt: now - 7 * DAY - 1 }, now)).toBe(true);
  });
  it('칸을 하나라도 채워야 내용 있음', () => {
    expect(hasContent({ fields: {}, lastStep: 'activity', savedAt: 0 })).toBe(false);
    expect(hasContent({ fields: { activity: 'x' }, lastStep: 'activity', savedAt: 0 })).toBe(true);
    expect(hasContent(null)).toBe(false);
  });
});
