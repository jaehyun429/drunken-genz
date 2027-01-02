// 3D ↔ 리스트 전환 (피그마 view-toggle 70:4092, 보관소). 테두리 #eee·그림자는 토큰에 없는 값이라 가장 가까운 neutral 200 · elevation 100
import { Pressable, View } from 'react-native';

import { effect, pending, primitive, token } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';
import { touchSlop } from '../touch';

const { spacing, radius } = primitive;
const ITEM = { width: 48, height: 36 };

export type ViewMode = '3d' | 'list';
const ITEMS: { mode: ViewMode; icon: IconName; label: string }[] = [
  { mode: '3d', icon: 'cube', label: '3D로 보기' },
  { mode: 'list', icon: 'hamburger', label: '리스트로 보기' },
];

export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (mode: ViewMode) => void }) {
  return (
    <View
      style={[
        effect.elevation[100],
        { alignSelf: 'flex-start', flexDirection: 'row', paddingHorizontal: spacing[2], paddingVertical: spacing[1], borderRadius: radius.full, borderWidth: token.border.default.weight, borderColor: pending.divider, backgroundColor: token.surface.primary },
      ]}>
      {ITEMS.map(({ mode, icon, label }) => {
        const selected = mode === value;
        return (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => onChange(mode)}
            hitSlop={touchSlop(ITEM.height)}
            style={{ ...ITEM, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: selected ? token.button.primary : 'transparent' }}>
            <Icon name={icon} size={32} color={selected ? token.icon.contrast : pending.viewToggleIdle} />
          </Pressable>
        );
      })}
    </View>
  );
}
