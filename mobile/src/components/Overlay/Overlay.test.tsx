import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { BottomSheet } from './BottomSheet';
import { MenuList } from './MenuList';
import { Popup } from './Popup';

it('BottomSheet: 바깥(닫기)을 누르면 onClose, 닫혀 있으면 안 보임', async () => {
  const [onClose, onPress] = [jest.fn(), jest.fn()];
  const view = await render(<BottomSheet visible title="이어서 쓸까요?" onClose={onClose} confirm={{ label: '이어서 쓰기', onPress }} cancel={{ label: '나중에', onPress: onClose }} />);
  await fireEvent.press(screen.getByRole('button', { name: '닫기' }));
  await fireEvent.press(screen.getByRole('button', { name: '이어서 쓰기' }));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(onPress).toHaveBeenCalledTimes(1);
  await view.rerender(<BottomSheet visible={false} title="이어서 쓸까요?" onClose={onClose} />);
  expect(screen.queryByText('이어서 쓸까요?')).toBeNull();
});

it('Popup: 취소가 없으면 버튼 하나, 있으면 둘', async () => {
  const [ok, no] = [jest.fn(), jest.fn()];
  const view = await render(<Popup visible title="저장했어요" confirm={{ label: '확인', onPress: ok }} />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  await view.rerender(<Popup visible title="그만 쓸까요?" confirm={{ label: '나가기', onPress: ok }} cancel={{ label: '취소', onPress: no }} />);
  await fireEvent.press(screen.getByRole('button', { name: '취소' }));
  expect(no).toHaveBeenCalledTimes(1);
  expect(ok).not.toHaveBeenCalled();
});

it('MenuList: 못 누르는 줄은 안 눌림', async () => {
  const [edit, remove] = [jest.fn(), jest.fn()];
  await render(<MenuList items={[{ label: '수정', onPress: edit }, { label: '삭제', onPress: remove, disabled: true }]} />);
  await fireEvent.press(screen.getByRole('menuitem', { name: '수정' }));
  await fireEvent.press(screen.getByRole('menuitem', { name: '삭제' }));
  expect(edit).toHaveBeenCalledTimes(1);
  expect(remove).not.toHaveBeenCalled();
});
