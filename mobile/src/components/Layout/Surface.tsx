// 상자. 모양은 피그마 카드·Result 와 같음 (바탕 surface, 테두리 1, 모서리 12). tone="blue" 는 고른 것·안내 강조 (blue 100)
import type { ReactNode } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';

import { pending, primitive, token } from '@/theme';

import type { Space } from './Stack';

const { spacing, radius, color } = primitive;
type Tone = 'default' | 'blue';

const box = (tone: Tone, gap: Space): ViewStyle => ({
  gap: spacing[gap],
  padding: spacing[4],
  borderRadius: radius[2],
  borderWidth: token.border.default.weight,
  borderColor: tone === 'blue' ? color.blue[100] : token.border.default.color,
  backgroundColor: tone === 'blue' ? color.blue[100] : token.surface.primary,
});

type Props = { tone?: Tone; gap?: Space; children: ReactNode } & ({ onPress?: undefined } | { onPress: () => void; accessibilityLabel: string });

export function Surface(props: Props) {
  const { tone = 'default', gap = 2, children } = props;
  if (!props.onPress) return <View style={box(tone, gap)}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      style={({ pressed }) => [box(tone, gap), pressed ? { backgroundColor: pending.cardPressed } : null]}>
      {children}
    </Pressable>
  );
}
