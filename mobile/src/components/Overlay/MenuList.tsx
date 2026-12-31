// ⋯ 메뉴 (피그마 menu-list 137:1915 — 홈·보관소 시안이 쓰는 쪽. 아이콘 있는 Menu 119:393 은 안 씀, M-15)
// 피그마 한 줄 높이는 22 인데 누르기 어려워 44 로 늘림. 놓는 자리는 화면이 정한다
import { Pressable, Text, View } from 'react-native';

import { effect, pending, primitive, token, typography } from '@/theme';

import { TOUCH_MIN } from '../touch';

const { spacing, radius } = primitive;
const MIN_WIDTH = 103;

export type MenuItem = { label: string; onPress: () => void; disabled?: boolean };

export function MenuList({ items }: { items: readonly MenuItem[] }) {
  return (
    <View
      accessibilityRole="menu"
      style={[
        effect.elevation[100],
        { alignSelf: 'flex-start', minWidth: MIN_WIDTH, borderRadius: radius[1], borderWidth: token.border.default.weight, borderColor: token.border.default.color, backgroundColor: token.menu.item.backgroundColor, overflow: 'hidden' },
      ]}>
      {items.map(({ label, onPress, disabled = false }) => (
        <Pressable
          key={label}
          accessibilityRole="menuitem"
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => ({ minHeight: TOUCH_MIN, justifyContent: 'center', paddingHorizontal: spacing[3], backgroundColor: pressed ? pending.cardPressed : 'transparent' })}>
          <Text style={[typography.textFont.detailB, { color: disabled ? pending.disabled.text : token.text.primary }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
