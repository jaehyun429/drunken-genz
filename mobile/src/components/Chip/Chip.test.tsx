import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';

import { pending } from '@/theme';

import { Chip, type ChipType } from './Chip';

const box = () => StyleSheet.flatten(screen.getByRole('button').props.style) as ViewStyle;
const check = () => screen.queryByTestId('icon-check', { includeHiddenElements: true });

it.each<ChipType>(['blue', 'yellow', 'purple'])('%s: 고르면 색과 ✓', async (type) => {
  const view = await render(<Chip label="일정 조율" type={type} onPress={() => {}} />);
  expect(box().backgroundColor).toBe(pending.chip.unselected.background);
  expect(check()).toBeNull();
  await view.rerender(<Chip label="일정 조율" type={type} selected onPress={() => {}} />);
  expect(box()).toMatchObject({ backgroundColor: pending.chip.selected[type].background, borderColor: pending.chip.selected[type].border });
  expect(check()).toBeTruthy();
  expect(screen.getByRole('button', { name: '일정 조율' })).toBeSelected();
});

it('비활성이면 안 눌림', async () => {
  const onPress = jest.fn();
  const view = await render(<Chip label="기타" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button'));
  await view.rerender(<Chip label="기타" disabled onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
});
