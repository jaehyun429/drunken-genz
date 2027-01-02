// 숫자가 붙는 작은 누름 (나도 궁금해요 3 · 도움이 됐어요 2). 시안 없음 — 칩 모양을 작게 (임시, M-16)
import { Pressable, Text } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { TOUCH_MIN } from '../touch';

const { spacing, radius } = primitive;
const HEIGHT = 28;
const SLOP = (TOUCH_MIN - HEIGHT) / 2;

type Props = {
  label: string;
  count: number;
  /** 내가 이미 누름 */
  active?: boolean;
  /** 누를 수 없음 (내 글·작성자) → 숫자만 보는 용도 */
  disabled?: boolean;
  onPress: () => void;
};

export function CountButton({ label, count, active = false, disabled = false, onPress }: Props) {
  const color = active ? token.text.brand : disabled ? token.text.secondary : token.text.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${count}${active ? ', 누름' : ''}`}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: SLOP, bottom: SLOP }}
      style={({ pressed }) => ({
        alignSelf: 'flex-start',
        minHeight: HEIGHT,
        justifyContent: 'center',
        paddingHorizontal: spacing[3],
        borderRadius: radius.full,
        borderWidth: token.border.default.weight,
        borderColor: active ? token.border.brand.color : token.border.default.color,
        backgroundColor: pressed ? pending.cardPressed : 'transparent',
      })}>
      <Text style={[typography.textFont.detailB, { color }]}>{`${label} ${count}`}</Text>
    </Pressable>
  );
}
