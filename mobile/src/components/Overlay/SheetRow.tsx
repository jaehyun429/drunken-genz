// 시트 안 메뉴 한 줄 (보관소·상세 ⋯). 피그마 menu-list 는 떠 있는 작은 메뉴라 시트용은 임시 (M-14 ④ · M-16)
import { Pressable } from 'react-native';

import { pending, primitive } from '@/theme';

import { Txt } from '../Layout/Txt';

const ROW = 48;

export function SheetRow({ label, onPress, danger = false }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ minHeight: ROW, justifyContent: 'center', borderRadius: primitive.radius[1], backgroundColor: pressed ? pending.cardPressed : 'transparent' })}>
      <Txt color={danger ? 'error' : 'primary'}>{label}</Txt>
    </Pressable>
  );
}
