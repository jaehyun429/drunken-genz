import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { Checkbox, Radio } from './Option';
import { Toggle, ToggleRow } from './Toggle';
import { ViewToggle } from './ViewToggle';

const hidden = { includeHiddenElements: true };

it('Checkbox: 고르면 ✓, 비활성이면 안 눌림', async () => {
  const onPress = jest.fn();
  const view = await render(<Checkbox label="과제전 시상식 준비" onPress={onPress} />);
  expect(screen.getByRole('checkbox', { name: '과제전 시상식 준비' })).not.toBeChecked();
  expect(screen.queryByTestId('icon-check', hidden)).toBeNull();
  await fireEvent.press(screen.getByRole('checkbox'));
  await view.rerender(<Checkbox label="과제전 시상식 준비" selected disabled onPress={onPress} />);
  expect(screen.getByRole('checkbox')).toBeChecked();
  expect(screen.getByTestId('icon-check', hidden)).toBeTruthy();
  await fireEvent.press(screen.getByRole('checkbox'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('Radio: 고르면 점', async () => {
  const view = await render(<Radio label="나만 보기" onPress={() => {}} />);
  expect(screen.queryByTestId('radio-dot')).toBeNull();
  await view.rerender(<Radio label="나만 보기" sub="기본" selected onPress={() => {}} />);
  expect(screen.getByRole('radio', { name: '나만 보기, 기본' })).toBeChecked();
  expect(screen.getByTestId('radio-dot')).toBeTruthy();
});

it('Toggle: 누르면 반대 값, 비활성이면 안 눌림', async () => {
  const onChange = jest.fn();
  const view = await render(<ToggleRow label="기록 알림 받기" value={false} onChange={onChange} />);
  await fireEvent.press(screen.getByRole('switch', { name: '기록 알림 받기' }));
  expect(onChange).toHaveBeenLastCalledWith(true);
  await view.rerender(<Toggle accessibilityLabel="기록 알림" value onChange={onChange} />);
  expect(screen.getByRole('switch')).toBeChecked();
  await fireEvent.press(screen.getByRole('switch'));
  expect(onChange).toHaveBeenLastCalledWith(false);
  await view.rerender(<Toggle accessibilityLabel="기록 알림" value disabled onChange={onChange} />);
  await fireEvent.press(screen.getByRole('switch'));
  expect(onChange).toHaveBeenCalledTimes(2);
});

it('ViewToggle: 고른 쪽이 selected, 누르면 그 모드', async () => {
  const onChange = jest.fn();
  await render(<ViewToggle value="3d" onChange={onChange} />);
  expect(screen.getByRole('button', { name: '3D로 보기' })).toBeSelected();
  await fireEvent.press(screen.getByRole('button', { name: '리스트로 보기' }));
  expect(onChange).toHaveBeenCalledWith('list');
});
