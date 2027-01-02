// 아래 탭바 (피그마 Navbar-bottom 64:3385) — 떠 있는 알약 모양. 모양만 맡고, 어디로 갈지는 onSelect 를 받는 쪽(탭 레이아웃)이 정한다
// 안 고른 탭 바탕이 피그마 변형마다 흰색·#F8F8F8 로 섞여 있어 바탕 없음으로 통일
import { Pressable, Text, View } from 'react-native';

import { effect, primitive, token, typography } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';

const { spacing, radius } = primitive;
const ICON_BOX = 48;

export type TabItem<K extends string = string> = { key: K; label: string; icon: IconName };

export const TAB_ITEMS = [
  { key: 'index', label: '홈', icon: 'home' },
  { key: 'archive', label: '내 경험', icon: 'folder' },
  { key: 'explore', label: '탐색', icon: 'search' },
  { key: 'profile', label: '프로필', icon: 'profile' },
] as const satisfies readonly TabItem[];
export type TabKey = (typeof TAB_ITEMS)[number]['key'];

export function TabBar({ current, onSelect }: { current: TabKey; onSelect: (key: TabKey) => void }) {
  return (
    <View
      accessibilityRole="tablist"
      style={[effect.elevation[100], { alignSelf: 'center', flexDirection: 'row', paddingHorizontal: spacing[2], paddingVertical: spacing[1], borderRadius: radius.full, backgroundColor: token.surface.primary }]}>
      {TAB_ITEMS.map(({ key, label, icon }) => {
        const selected = key === current;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => onSelect(key)}
            style={{ alignItems: 'center', paddingHorizontal: spacing[3], paddingBottom: spacing[2], borderRadius: radius.full, backgroundColor: selected ? token.button.secondaryPressed : 'transparent' }}>
            <View style={{ width: ICON_BOX, height: ICON_BOX, marginBottom: -spacing[3], alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={icon} size={32} color={selected ? token.icon.primary : token.icon.secondary} />
            </View>
            <Text style={[typography.buttonFont.small, { color: selected ? token.text.primary : token.text.secondary }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
