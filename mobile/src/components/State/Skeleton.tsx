// 불러오는 중 자리 (피그마 Skeleton 120:499) — "공식 활동 검색 결과를 기다리는 동안 사용합니다"
// 피그마는 멈춘 그림. 반짝이는 움직임은 넣지 않음 (M-16)
import { View } from 'react-native';

import { primitive, token } from '@/theme';

const { spacing, radius } = primitive;
const MARK = 24;
const BAR = 10;
// 피그마 막대 너비 218·156·186 을 남는 자리(290) 비율로
const WIDTHS = ['75%', '54%', '64%'] as const;

export function Skeleton({ rows = 3 }: { rows?: number }) {
  const fill = token.border.default.color;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="불러오는 중"
      accessibilityState={{ busy: true }}
      style={{ gap: spacing[3], padding: spacing[4], borderRadius: radius[2], borderWidth: token.border.default.weight, borderColor: token.border.default.color, backgroundColor: token.surface.primary }}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} testID="skeleton-row" style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
          <View style={{ width: MARK, height: MARK, borderRadius: radius[1], backgroundColor: fill }} />
          <View style={{ flex: 1 }}>
            <View style={{ width: WIDTHS[i % WIDTHS.length], height: BAR, borderRadius: radius.full, backgroundColor: fill }} />
          </View>
        </View>
      ))}
    </View>
  );
}
