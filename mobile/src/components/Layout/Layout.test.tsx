import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { primitive } from '@/theme';

import { ListRow } from '../List/ListRow';
import { ProgressStepper } from '../Progress/ProgressStepper';
import { SegmentedControl } from '../Selection/SegmentedControl';
import { LabeledText, Section } from './Section';
import { Surface } from './Surface';

it('ProgressStepper: 지금 단계까지 채우고, 스크린리더는 한 번에 읽음', async () => {
  await render(<ProgressStepper label="기록하기" step={3} />);
  expect(screen.getAllByTestId('step-done')).toHaveLength(3);
  expect(screen.getAllByTestId('step-left')).toHaveLength(4);
  expect(screen.getByRole('progressbar', { name: '기록하기, 7단계 중 3단계' })).toBeTruthy();
});

it('ListRow: 고르는 목록이면 화살표 대신 ✓', async () => {
  const onPress = jest.fn();
  const view = await render(<ListRow title="동아리 홍보" detail="2026.03" accessibilityLabel="동아리 홍보" onPress={onPress} />);
  expect(screen.getByTestId('icon-chevron-right', { includeHiddenElements: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '동아리 홍보' }));
  expect(onPress).toHaveBeenCalledTimes(1);
  await view.rerender(<ListRow title="동아리 홍보" accessibilityLabel="동아리 홍보" onPress={onPress} selected />);
  expect(screen.queryByTestId('icon-chevron-right', { includeHiddenElements: true })).toBeNull();
  expect(screen.getByRole('button', { selected: true })).toBeTruthy();
});

it('SegmentedControl: 누른 쪽 key 를 넘김', async () => {
  const onChange = jest.fn();
  await render(<SegmentedControl items={[{ key: 'a', label: '내 경험' }, { key: 'b', label: '담은 질문' }]} selected="a" onChange={onChange} />);
  expect(screen.getByRole('tab', { name: '내 경험', selected: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: '담은 질문' }));
  expect(onChange).toHaveBeenCalledWith('b');
});

it('Section: 필수는 스크린리더 이름에도 / LabeledText: 값이 없으면 안 보임', async () => {
  await render(
    <>
      <Section title="활동명" required />
      <LabeledText label="상황" values={['', null]} />
      <LabeledText label="한 일" values={['기획', '', '홍보']} />
    </>,
  );
  expect(screen.getByRole('header', { name: '활동명, 필수' })).toBeTruthy();
  expect(screen.queryByText('상황')).toBeNull();
  expect(screen.getByText('기획 · 홍보')).toBeTruthy();
});

it('Surface: onPress 가 있을 때만 버튼', async () => {
  const onPress = jest.fn();
  const view = await render(<Surface>{null}</Surface>);
  expect(screen.queryByRole('button')).toBeNull();
  await view.rerender(<Surface onPress={onPress} accessibilityLabel="열기">{null}</Surface>);
  const button = screen.getByRole('button', { name: '열기' });
  expect(StyleSheet.flatten(button.props.style)).toMatchObject({ padding: primitive.spacing[4] });
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalledTimes(1);
});
