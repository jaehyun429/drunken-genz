import { describe, expect, it } from '@jest/globals';

import { hasLink, policyLinks } from './links';

describe('정책 링크', () => {
  it('https 주소만 링크로 본다 (빈 값·TODO 글자면 버튼 숨김)', () => {
    expect(['', 'TODO', 'http://a.com', 'https://', 'https://a.com/terms'].map(hasLink)).toEqual([false, false, false, false, true]);
  });
  it('주소가 있는 것만 나온다', () => {
    expect(policyLinks({ terms: '', privacy: '', accountDeletion: 'https://a.com/d' })).toEqual([]);
    expect(policyLinks({ terms: '', privacy: 'https://a.com/p', accountDeletion: '' }).map((l) => l.label)).toEqual(['개인정보 처리방침']);
  });
});
