import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';

import { pending, token } from '@/theme';

import { TOUCH_MIN } from '../touch';
import { BottomCta } from './BottomCta';
import { Button, type ButtonSize, type ButtonVariant } from './Button';
import { TextButton } from './TextButton';

const boxOf = () => StyleSheet.flatten(screen.getByRole('button').props.style) as ViewStyle;
const noop = () => {};

describe('Button', () => {
  it.each<[ButtonVariant, string, string]>([
    ['filled', token.button.primary, token.button.primaryPressed],
    ['clear', 'transparent', token.button.secondaryPressed],
    ['outline', 'transparent', token.button.secondaryPressed],
    ['accent', token.button.accent, token.button.accentPressed],
  ])('%s: 기본·눌림 바탕이 토큰대로', async (variant, normal, pressed) => {
    const view = await render(<Button label="다음" variant={variant} onPress={noop} />);
    expect(boxOf().backgroundColor).toBe(normal);
    await view.rerender(<Button label="다음" variant={variant} onPress={noop} forcePressed />);
    expect(boxOf().backgroundColor).toBe(pressed);
  });

  it('누르면 onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="다음" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '다음' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([{ disabled: true }, { loading: true }])('%o 이면 안 눌리고, 눌린 모양도 안 됨', async (state) => {
    const onPress = jest.fn();
    await render(<Button label="저장" onPress={onPress} forcePressed {...state} />);
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeDisabled();
    expect(boxOf().backgroundColor).not.toBe(token.button.primaryPressed);
  });

  it('비활성은 임시 색, 불러오는 중은 원래 색 + busy', async () => {
    const view = await render(<Button label="저장" onPress={noop} disabled />);
    expect(boxOf().backgroundColor).toBe(pending.disabled.background);
    await view.rerender(<Button label="저장" onPress={noop} loading />);
    expect(boxOf().backgroundColor).toBe(token.button.primary);
    expect(screen.getByRole('button')).toBeBusy();
  });

  it.each<ButtonSize>(['large', 'medium', 'small'])('%s: 아이콘만 있어도 누르는 곳이 44 이상, 이름이 있음', async (size) => {
    await render(<Button icon="plus" accessibilityLabel="기록 추가" size={size} onPress={noop} />);
    const button = screen.getByRole('button', { name: '기록 추가' });
    const side = 20 + 2 * Number(boxOf().padding);
    const slop = button.props.hitSlop as { top: number; bottom: number; left: number; right: number };
    expect(side + slop.top + slop.bottom).toBeGreaterThanOrEqual(TOUCH_MIN);
    expect(side + slop.left + slop.right).toBeGreaterThanOrEqual(TOUCH_MIN);
  });
});

it('BottomCta: 보조가 왼쪽, 주가 오른쪽. 하나만도 됨', async () => {
  const view = await render(<BottomCta primary={{ label: '다음', onPress: noop }} secondary={{ label: '저장하기', onPress: noop }} />);
  expect(screen.getAllByRole('button').map((b) => b.props.accessibilityLabel)).toEqual(['저장하기', '다음']);
  await view.rerender(<BottomCta primary={{ label: '다음', onPress: noop }} />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
});

it('TextButton: 비활성이면 안 눌림, 화살표는 켤 때만', async () => {
  const onPress = jest.fn();
  const view = await render(<TextButton label="자세히 보기" showChevron onPress={onPress} />);
  expect(screen.getByTestId('icon-chevron-right', { includeHiddenElements: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button'));
  await view.rerender(<TextButton label="자세히 보기" disabled onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId('icon-chevron-right', { includeHiddenElements: true })).toBeNull();
});

it('BottomCta: 시안대로 높이 40, 누르는 곳은 44', async () => {
  await render(<BottomCta primary={{ label: '다음', onPress: noop }} secondary={{ label: '이전', onPress: noop }} />);
  for (const name of ['이전', '다음']) {
    const button = screen.getByRole('button', { name });
    expect(StyleSheet.flatten(button.props.style)).toMatchObject({ minHeight: 40 });
    expect(button.props.hitSlop).toMatchObject({ top: 2, bottom: 2 });
  }
});
