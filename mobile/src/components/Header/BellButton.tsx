// 알림 버튼 (피그마 notification 168:10856). 안 읽은 알림이 있으면 빨간 점
import { Pressable, View } from 'react-native';

import { effect, pending, primitive, token } from '@/theme';

import { Icon } from '../Icon/Icon';
import { touchSlop } from '../touch';

const { spacing, radius } = primitive;
const ICON = 24;
const DOT = 5;
// 점 가운데가 종 가운데에서 오른쪽 7 · 위 8 (피그마 그림에서 잰 값)
const DOT_AT = { x: 7, y: -8 };
const SIZE = ICON + spacing[2] * 2 + token.border.default.weight * 2;

export function BellButton({ unread, onPress }: { unread: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread ? '알림, 안 읽은 알림 있음' : '알림'}
      onPress={onPress}
      hitSlop={touchSlop(SIZE, SIZE)}
      style={[
        effect.elevation[100],
        { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: token.border.default.weight, borderColor: pending.divider, backgroundColor: token.surface.primary },
      ]}>
      <Icon name="bell" size={24} />
      {unread ? <View testID="bell-dot" style={{ position: 'absolute', transform: [{ translateX: DOT_AT.x }, { translateY: DOT_AT.y }], width: DOT, height: DOT, borderRadius: radius.full, backgroundColor: token.button.accent }} /> : null}
    </Pressable>
  );
}
