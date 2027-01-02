// 둘 중 하나로 전환 (피그마 Segmented Control 119:367) — "나만 보기와 공개용 내용을 전환합니다". 탭 두 개에도 씀
import { Pressable, View } from 'react-native';

import { primitive, token } from '@/theme';

import { Txt } from '../Layout/Txt';
import { touchSlop } from '../touch';

const { spacing, radius, color } = primitive;
const HEIGHT = 36;

export function SegmentedControl<K extends string>({ items, selected, onChange }: { items: readonly { key: K; label: string }[]; selected: K; onChange: (key: K) => void }) {
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', gap: spacing[1], padding: spacing[1], borderRadius: radius[2], borderWidth: token.border.default.weight, borderColor: token.border.default.color, backgroundColor: token.surface.primary }}>
      {items.map((it) => {
        const on = it.key === selected;
        return (
          <Pressable
            key={it.key}
            accessibilityRole="tab"
            accessibilityLabel={it.label}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(it.key)}
            hitSlop={touchSlop(HEIGHT)}
            style={{ flex: 1, minHeight: HEIGHT, alignItems: 'center', justifyContent: 'center', borderRadius: radius[1], backgroundColor: on ? color.blue[100] : 'transparent' }}>
            <Txt variant={on ? 'bodyB' : 'bodyM'} color={on ? 'primary' : 'secondary'}>{it.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
