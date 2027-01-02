import { expect, test } from '@jest/globals';

import { FONT_SOURCES } from './fonts';
import { typography } from './tokens';

test('typography 토큰이 쓰는 글꼴은 전부 앱에 들어 있다', () => {
  const used = Object.values(typography).flatMap((group) => Object.values(group).map((style) => style.fontFamily));
  expect(used.length).toBeGreaterThan(0);
  expect(used.filter((name) => !(name in FONT_SOURCES))).toEqual([]);
});
