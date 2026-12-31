// 카드 안 아이콘 버튼 (별·⋯). 나란히 붙는 짝과 겹치지 않게 바깥쪽(side)으로만 누르는 곳을 넓힘
import { Pressable } from 'react-native';

import { token } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';
import { TOUCH_MIN } from '../touch';

const SIZE = 32;
const EXTRA = (TOUCH_MIN - SIZE) / 2;

export function CardIconButton({ name, label, selected, onPress, side }: { name: IconName; label: string; selected?: boolean; onPress: () => void; side: 'left' | 'right' }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      hitSlop={{ top: EXTRA, bottom: EXTRA, left: side === 'left' ? EXTRA * 2 : 0, right: side === 'right' ? EXTRA * 2 : 0 }}>
      <Icon name={name} size={SIZE} color={token.icon.secondary} />
    </Pressable>
  );
}
