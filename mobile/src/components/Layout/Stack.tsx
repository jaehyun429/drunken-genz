// 줄 세우기. 간격은 피그마 spacing 번호로만 (gap={2} = spacing-2 = 8)
import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { primitive } from '@/theme';

export type Space = keyof typeof primitive.spacing;
type Props = Pick<ViewProps, 'onLayout' | 'testID'> & { gap?: Space; row?: boolean; wrap?: boolean; align?: 'center' | 'flex-start' | 'flex-end'; justify?: 'space-between' | 'flex-end' | 'center'; flex?: boolean; children?: ReactNode };

export function Stack({ gap, row, wrap, align, justify, flex, children, ...rest }: Props) {
  return (
    <View
      {...rest}
      style={{
        flexDirection: row ? 'row' : 'column',
        flexWrap: wrap ? 'wrap' : 'nowrap',
        alignItems: align ?? (row ? 'center' : 'stretch'),
        justifyContent: justify,
        gap: gap === undefined ? undefined : primitive.spacing[gap],
        ...(flex ? { flex: 1 } : null),
      }}>
      {children}
    </View>
  );
}
