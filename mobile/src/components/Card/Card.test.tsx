import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { StatusBadge } from '../Badge/Badge';
import { ExperienceCard } from './ExperienceCard';
import { QuestionCard } from './QuestionCard';

it('ExperienceCard: 저장한 것은 배지, 쓰다 만 것은 안내 글', async () => {
  const onPress = jest.fn();
  const view = await render(<ExperienceCard title="과제전" status="팀장 · 대면" badges={<StatusBadge value="done" />} metadata="2025.10" onPress={onPress} />);
  expect(screen.getByText('끝')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
  await view.rerender(<ExperienceCard title="과제전" badges={<StatusBadge value="done" />} draftStatus="완성되지 않은 기록이에요" onPress={onPress} />);
  expect(screen.getByText('완성되지 않은 기록이에요')).toBeTruthy();
  expect(screen.queryByText('끝')).toBeNull();
});

it('QuestionCard: 글·별·메뉴가 따로 눌림', async () => {
  const [onPress, onToggleSaved, onMenu] = [jest.fn(), jest.fn(), jest.fn()];
  const view = await render(<QuestionCard type="try_next" text="총괄을 맡았다면?" memo="다음 학기에" onPress={onPress} onToggleSaved={onToggleSaved} onMenu={onMenu} />);
  expect(screen.getByText('다음 학기에')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '질문 담기' }));
  await fireEvent.press(screen.getByRole('button', { name: '질문 메뉴' }));
  expect(onPress).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: '해볼 것. 총괄을 맡았다면?' }));
  for (const f of [onPress, onToggleSaved, onMenu]) expect(f).toHaveBeenCalledTimes(1);
  await view.rerender(<QuestionCard type="try_next" text="총괄을 맡았다면?" saved onToggleSaved={onToggleSaved} />);
  expect(screen.getByRole('button', { name: '담기 해제' })).toBeSelected();
});

it('QuestionCard: 해봤어요는 연결된 기록만, 별·메뉴 없음', async () => {
  await render(<QuestionCard type="done" text="해본 질문" memo="안 보임" linkedTitle="학과 과제전" />);
  expect(screen.getByText('연결된 기록 | 학과 과제전')).toBeTruthy();
  expect(screen.queryByText('안 보임')).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});
