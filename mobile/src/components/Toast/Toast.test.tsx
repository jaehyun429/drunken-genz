import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';

import { Toast, useToast } from './Toast';

beforeEach(() => void jest.useFakeTimers());
afterEach(() => void jest.useRealTimers());

it('success 는 ✓, 액션은 눌림', async () => {
  const onPress = jest.fn();
  await render(<Toast type="success" message="저장했어요" action={{ label: '되돌리기', onPress }} />);
  expect(screen.getByTestId('icon-check', { includeHiddenElements: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '되돌리기' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('안내 3초, 액션이 있으면 5초 뒤 사라짐. 새로 띄우면 다시 잼', async () => {
  const { result } = await renderHook(() => useToast());
  await act(async () => result.current.show({ message: '하나' }));
  await act(async () => void jest.advanceTimersByTime(2000));
  await act(async () => result.current.show({ message: '둘' }));
  await act(async () => void jest.advanceTimersByTime(2000));
  expect(result.current.toast?.message).toBe('둘');
  await act(async () => void jest.advanceTimersByTime(1000));
  expect(result.current.toast).toBeNull();
  await act(async () => result.current.show({ message: '셋', action: { label: '취소', onPress: () => {} } }));
  await act(async () => void jest.advanceTimersByTime(4000));
  expect(result.current.toast).not.toBeNull();
  await act(async () => void jest.advanceTimersByTime(1000));
  expect(result.current.toast).toBeNull();
});
