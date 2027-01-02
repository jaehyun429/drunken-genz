import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { InlineNotice } from './InlineNotice';
import { Result } from './Result';
import { Skeleton } from './Skeleton';
import { Unavailable } from './Unavailable';

const icon = (name: string) => screen.queryByTestId(`icon-${name}`, { includeHiddenElements: true });

it('Result: 종류마다 그림, 다시 시도 중에는 안 눌림', async () => {
  const onPress = jest.fn();
  const view = await render(<Result title="아직 없어요" />);
  expect(icon('folder')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
  await view.rerender(<Result type="error" title="실패했어요" action={{ label: '다시 시도', onPress }} />);
  expect(icon('search')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));
  await view.rerender(<Result type="error" title="실패했어요" action={{ label: '다시 시도', onPress, loading: true }} />);
  await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('Skeleton: 스크린리더에는 하나로 "불러오는 중"', async () => {
  await render(<Skeleton rows={4} />);
  expect(screen.getByRole('progressbar', { name: '불러오는 중' })).toBeTruthy();
  expect(screen.getAllByTestId('skeleton-row')).toHaveLength(4);
});

it('InlineNotice: 아이콘은 줄 때만', async () => {
  const view = await render(<InlineNotice text="안내" />);
  expect(icon('lock')).toBeNull();
  await view.rerender(<InlineNotice text="안내" icon="lock" />);
  expect(icon('lock')).toBeTruthy();
});

it('Unavailable: 돌아갈 곳이 있을 때만 버튼', async () => {
  const onBack = jest.fn();
  const view = await render(<Unavailable />);
  expect(screen.getByText('지금은 볼 수 없는 글이에요')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
  await view.rerender(<Unavailable onBack={onBack} />);
  await fireEvent.press(screen.getByRole('button', { name: '돌아가기' }));
  expect(onBack).toHaveBeenCalledTimes(1);
});
