// 칩 (피그마 Chip 118:386) — "기록의 한 일과 탐색의 필터를 선택합니다". type = 피그마 Type(고른 색). 고르면 ✓ 가 붙는다
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { Icon } from '../Icon/Icon';
import { touchSlop } from '../touch';

const { spacing, radius } = primitive;
const HEIGHT = 38;

export type ChipType = keyof typeof pending.chip.selected;
export type ChipProps = { label: string; selected?: boolean; type?: ChipType; onPress: () => void; disabled?: boolean; accessibilityLabel?: string };

export function Chip({ label, selected = false, type = 'blue', onPress, disabled = false, accessibilityLabel }: ChipProps) {
  const color = selected ? pending.chip.selected[type] : pending.chip.unselected;
  // TODO(디자인): M-16 비활성·눌림은 임시
  const text = disabled ? pending.disabled.text : color.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={touchSlop(HEIGHT)}
      style={({ pressed }) => ({
        minHeight: HEIGHT,
        maxWidth: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[1],
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[2],
        borderRadius: radius.full,
        borderWidth: token.border.default.weight,
        borderColor: disabled ? pending.disabled.background : color.border,
        backgroundColor: disabled ? pending.disabled.background : pressed && !selected ? token.button.secondaryPressed : color.background,
      })}>
      {selected ? <Icon name="check" color={text} /> : null}
      <Text style={[typography.textFont.bodyB, { flexShrink: 1, color: text }]}>{label}</Text>
    </Pressable>
  );
}

/** 칩 여러 개를 줄바꿈해서 놓기 */
export function ChipGroup({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] }}>{children}</View>;
}
