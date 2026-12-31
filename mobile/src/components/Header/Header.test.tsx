import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { TabBar } from '../TabBar/TabBar';
import { BellButton } from './BellButton';
import { Header } from './Header';
import { ListHeader } from './ListHeader';

it('Header: 상세는 뒤로·오른쪽 버튼, 뒤로가 없으면 안 그림', async () => {
  const [onBack, onPress] = [jest.fn(), jest.fn()];
  const view = await render(<Header title="경험 카드" onBack={onBack} action={{ icon: 'meatball', accessibilityLabel: '메뉴', onPress }} />);
  await fireEvent.press(screen.getByRole('button', { name: '뒤로' }));
  await fireEvent.press(screen.getByRole('button', { name: '메뉴' }));
  expect(onBack).toHaveBeenCalledTimes(1);
  expect(onPress).toHaveBeenCalledTimes(1);
  await view.rerender(<Header type="home" title="서비스명" />);
  expect(screen.getByRole('header', { name: '서비스명' })).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

it('ListHeader: 오른쪽 버튼', async () => {
  const onPress = jest.fn();
  await render(<ListHeader title="제목" description="설명" action={{ label: '모두 보기', onPress }} />);
  await fireEvent.press(screen.getByRole('button', { name: '모두 보기' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('BellButton: 안 읽은 알림이 있을 때만 점', async () => {
  const view = await render(<BellButton unread onPress={() => {}} />);
  expect(screen.getByTestId('bell-dot')).toBeTruthy();
  expect(screen.getByRole('button', { name: '알림, 안 읽은 알림 있음' })).toBeTruthy();
  await view.rerender(<BellButton unread={false} onPress={() => {}} />);
  expect(screen.queryByTestId('bell-dot')).toBeNull();
});

it('TabBar: 고른 탭 표시, 누르면 그 탭', async () => {
  const onSelect = jest.fn();
  await render(<TabBar current="index" onSelect={onSelect} />);
  expect(screen.getAllByRole('tab')).toHaveLength(4);
  expect(screen.getByRole('tab', { name: '홈' })).toBeSelected();
  await fireEvent.press(screen.getByRole('tab', { name: '내 경험' }));
  expect(onSelect).toHaveBeenCalledWith('archive');
});
