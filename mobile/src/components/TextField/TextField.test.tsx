import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { pending, token } from '@/theme';

import { fieldBox } from './FieldFrame';
import { SearchField } from './SearchField';
import { TextArea } from './TextArea';
import { TextField } from './TextField';
import { countText, limitText } from './textLength';

const noop = () => {};

describe('글자 수', () => {
  it('이모지 하나 = 한 글자 (서버 char_length 와 같게)', () => {
    expect(countText('가나😀')).toBe(3);
    expect(limitText('가나😀다', 3)).toBe('가나😀');
    expect(limitText('가나', undefined)).toBe('가나');
  });

  it('넘치면 잘라서 알려주고, 센 수를 보여줌', async () => {
    const onChangeText = jest.fn();
    await render(<TextArea label="한 줄" value="😀😀" maxLength={3} onChangeText={onChangeText} />);
    expect(screen.getByText('2 / 3')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('한 줄'), '😀😀😀😀');
    expect(onChangeText).toHaveBeenCalledWith('😀😀😀');
  });
});

it('상자 색: 기본 → 포커스 → 채움 → 틀림 → 못 고침', () => {
  const off = { focused: false, filled: false, error: false, disabled: false };
  expect(fieldBox(off)).toMatchObject({ borderColor: token.border.default.color, backgroundColor: token.field.background });
  expect(fieldBox({ ...off, focused: true })).toMatchObject({ borderColor: token.border.brand.color, backgroundColor: token.field.backgroundFocused });
  expect(fieldBox({ ...off, filled: true })).toMatchObject({ borderColor: token.border.brand.color, backgroundColor: token.field.background });
  expect(fieldBox({ ...off, focused: true, error: true }).borderColor).toBe(pending.error.border);
  expect(fieldBox({ ...off, disabled: true }).backgroundColor).toBe(pending.disabled.background);
});

it('TextField: 에러 글이 보이고 스크린리더 힌트로도. 못 고침이면 editable=false', async () => {
  const view = await render(<TextField label="활동명" required value="" error="2자 이상 적어 주세요" onChangeText={noop} />);
  const input = screen.getByLabelText('활동명, 필수');
  expect(screen.getByText('2자 이상 적어 주세요')).toBeTruthy();
  expect(input.props.accessibilityHint).toBe('2자 이상 적어 주세요');
  await view.rerender(<TextField label="활동명" value="진행 중" disabled onChangeText={noop} />);
  expect(screen.getByLabelText('활동명').props.editable).toBe(false);
});

it('SearchField: 글자가 있을 때만 지우기, 누르면 빈 글자', async () => {
  const onChangeText = jest.fn();
  const view = await render(<SearchField label="찾기" value="" onChangeText={onChangeText} />);
  expect(screen.queryByRole('button')).toBeNull();
  await view.rerender(<SearchField label="찾기" value="과준" onChangeText={onChangeText} />);
  await fireEvent.press(screen.getByRole('button', { name: '검색어 지우기' }));
  expect(onChangeText).toHaveBeenCalledWith('');
});
