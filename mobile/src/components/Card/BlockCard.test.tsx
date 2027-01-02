import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { BlockCard, SlideButtons } from './BlockCard';

it('리스트: 카드·질문·메뉴가 따로 눌림', async () => {
  const [onPress, onPressQuestions, onMenu] = [jest.fn(), jest.fn(), jest.fn()];
  await render(<BlockCard title="과제전" metadata="2026.09" questionCount={4} onPress={onPress} onPressQuestions={onPressQuestions} onMenu={onMenu} />);
  await fireEvent.press(screen.getByRole('button', { name: '이 경험에서 나온 질문 4개' }));
  await fireEvent.press(screen.getByRole('button', { name: '과제전 메뉴' }));
  expect(onPress).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('과제전'));
  for (const f of [onPress, onPressQuestions, onMenu]) expect(f).toHaveBeenCalledTimes(1);
});

it('쓰다 만 기록은 이어서 작성하기, 3D 카드는 자세히 보기', async () => {
  const onPress = jest.fn();
  const view = await render(<BlockCard title="튜터링" draft onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: '이어서 작성하기' }));
  await view.rerender(<BlockCard layout="floating" title="튜터링" draft questionCount={2} onPress={onPress} />);
  expect(screen.getByText('완성되지 않은 경험이에요')).toBeTruthy();
  expect(screen.queryByText(/나온 질문/)).toBeNull();
  await view.rerender(<BlockCard layout="floating" title="튜터링" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: '자세히 보기' }));
  expect(onPress).toHaveBeenCalledTimes(2);
});

it('SlideButtons: 고정돼 있으면 고정 풀기', async () => {
  const onPress = jest.fn();
  await render(<SlideButtons pinned onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: '고정 풀기' }));
  expect(onPress).toHaveBeenCalledWith('pin');
});
