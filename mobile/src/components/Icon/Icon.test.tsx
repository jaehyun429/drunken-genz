import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { token } from '@/theme';

import { Icon, ICON_NAMES } from './Icon';

it('24종이 두 크기 모두 그려지고, 색은 tintColor 로', async () => {
  expect(ICON_NAMES).toHaveLength(24);
  for (const name of ICON_NAMES) {
    for (const size of [20, 32] as const) {
      const view = await render(<Icon name={name} size={size} color={token.icon.brand} />);
      const image = screen.getByTestId(`icon-${name}`, { includeHiddenElements: true });
      expect(image.props.source).toBeTruthy();
      expect(StyleSheet.flatten(image.props.style)).toMatchObject({ width: size, height: size, tintColor: token.icon.brand });
      await view.unmount();
    }
  }
});

it('스크린리더는 건너뛴다', async () => {
  await render(<Icon name="plus" />);
  expect(screen.queryByTestId('icon-plus')).toBeNull();
});
