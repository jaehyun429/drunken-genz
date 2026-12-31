// 목록 한 줄 (피그마 List Row 119:378) — "공식 활동 검색 결과와 보관소 목록에 사용하는 텍스트 행"
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { pending, primitive, token } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';
import { Stack } from '../Layout/Stack';
import { Txt } from '../Layout/Txt';

const { spacing, radius, color } = primitive;
const MIN_HEIGHT = 64;

type Props = {
  title: ReactNode;
  detail?: string;
  icon?: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  /** 고르는 목록일 때: 고르면 파란 바탕 + ✓ (피그마에 없음, M-16) */
  selected?: boolean;
};

export function ListRow({ title, detail, icon, onPress, accessibilityLabel, selected }: Props) {
  const choosing = selected !== undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={choosing ? { selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: MIN_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
        padding: spacing[3],
        borderRadius: radius[2],
        borderWidth: token.border.default.weight,
        borderColor: selected ? token.border.brand.color : token.border.default.color,
        backgroundColor: pressed ? pending.cardPressed : selected ? color.blue[100] : token.surface.primary,
      })}>
      {icon ? <Icon name={icon} /> : null}
      <View style={{ flex: 1 }}>
        <Stack gap={1}>
          <Txt variant="bodyB">{title}</Txt>
          {detail ? <Txt variant="detailM" color="secondary">{detail}</Txt> : null}
        </Stack>
      </View>
      {choosing ? selected ? <Icon name="check" color={token.icon.brand} /> : null : <Icon name="chevron-right" />}
    </Pressable>
  );
}
