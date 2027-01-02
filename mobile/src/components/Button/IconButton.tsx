// 아이콘만 있는 누름 (⋯ 메뉴·✕ 닫기, 카드 밖). 보이는 크기 20, 누르는 곳 44
import { Pressable } from 'react-native';

import { token } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';
import { TOUCH_MIN } from '../touch';

const SIZE = 20;

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={(TOUCH_MIN - SIZE) / 2} onPress={onPress}>
      <Icon name={icon} size={SIZE} color={token.icon.secondary} />
    </Pressable>
  );
}
