import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, type TextStyle } from 'react-native';

import { GENRES } from '@/constants/choices';
import { primitive, token } from '@/theme';

import { Badge, GenreBadge, StatusBadge, VisibilityBadge } from './Badge';

const color = (text: string) => (StyleSheet.flatten(screen.getByText(text).props.style) as TextStyle).color;

it('fill 은 밝은 글자, weak 는 같은 계열 진한 글자', async () => {
  await render(<><Badge label="가" color="red" /><Badge label="나" color="red" type="weak" size="small" /></>);
  expect(color('가')).toBe(token.text.contrast);
  expect(color('나')).toBe(primitive.color.red[400]);
});

it('상태·공개 범위 글자', async () => {
  await render(<><StatusBadge value="in_progress" /><StatusBadge value="done" /><VisibilityBadge value="anonymous" /><VisibilityBadge value="처음 보는 값" /></>);
  for (const text of ['진행 중', '끝', '익명 공개', '나만 보기']) expect(screen.getByText(text)).toBeTruthy();
});

it('분야 9개 모두 색이 있고, 모르는 분야도 글자는 보임', async () => {
  await render(<>{[...GENRES, '새 분야'].map((g) => <GenreBadge key={g} value={g} />)}</>);
  expect(color('음악·공연')).toBe(primitive.color.red[400]);
  expect(color('새 분야')).toBe(token.text.secondary);
  // 기타 말고는 회색이 없어야 함 (빠뜨린 분야 찾기)
  expect(GENRES.filter((g) => color(g) === token.text.secondary)).toEqual(['기타']);
});
