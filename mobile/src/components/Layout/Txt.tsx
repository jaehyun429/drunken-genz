// 글자. 크기·굵기는 피그마 글자 토큰 이름(variant), 색은 용도 이름(color)으로만 고른다
import { Text, type TextProps } from 'react-native';

import { pending, token, typography } from '@/theme';

const COLOR = { ...token.text, error: pending.error.text } as const;

export type TxtVariant = keyof typeof typography.textFont;
export type TxtColor = keyof typeof COLOR;
type Props = Omit<TextProps, 'style'> & { variant?: TxtVariant; color?: TxtColor; center?: boolean; underline?: boolean; flex?: boolean };

export function Txt({ variant = 'bodyM', color = 'primary', center, underline, flex, ...rest }: Props) {
  return (
    <Text
      {...rest}
      style={[typography.textFont[variant], { color: COLOR[color] }, center ? { textAlign: 'center' } : null, underline ? { textDecorationLine: 'underline' } : null, flex ? { flex: 1 } : null]}
    />
  );
}
