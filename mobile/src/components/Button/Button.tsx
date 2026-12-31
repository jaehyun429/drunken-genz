// 버튼 (피그마 Button 103:3805 · Button-accent 100:3243)
// variant = 피그마 Style(Filled·Clear·Outline) + Accent, size = 피그마 Size. label 이 없으면 아이콘만(Content=Icon)
import { ActivityIndicator, Pressable, Text, View, type ViewStyle } from 'react-native';

import { effect, pending, primitive, token, typography } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';
import { touchSlop } from '../touch';

const { spacing, radius } = primitive;
const ICON = 20;

export type ButtonVariant = 'filled' | 'clear' | 'outline' | 'accent';
export type ButtonSize = 'large' | 'medium' | 'small';

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** 남은 너비를 다 채움 (가로로 나란히 놓을 때도 같은 너비) */
  stretch?: boolean;
  /** 시안이 높이를 따로 정한 곳 (Bottom CTA 40) */
  minHeight?: number;
  /** 갤러리에서 눌린 모양을 보여줄 때만 */
  forcePressed?: boolean;
};
type WithLabel = { label: string; leftIcon?: IconName; rightIcon?: IconName; accessibilityLabel?: string };
type IconOnly = { label?: undefined; icon: IconName; accessibilityLabel: string };
export type ButtonProps = Common & (WithLabel | IconOnly);

const SIZE = {
  large: { font: typography.buttonFont.large, y: spacing[3], x: spacing[4], iconPad: spacing[3] },
  medium: { font: typography.buttonFont.medium, y: spacing[2], x: spacing[3], iconPad: spacing[2] },
  small: { font: typography.buttonFont.small, y: spacing[1], x: spacing[2], iconPad: spacing[1] },
} as const;

const COLOR = {
  filled: { background: token.button.primary, pressed: token.button.primaryPressed, content: token.text.contrast },
  clear: { background: 'transparent', pressed: token.button.secondaryPressed, content: token.text.brand },
  outline: { background: 'transparent', pressed: token.button.secondaryPressed, content: token.text.brand },
  accent: { background: token.button.accent, pressed: token.button.accentPressed, content: token.icon.contrast },
} as const;

function boxStyle(variant: ButtonVariant, size: ButtonSize, iconOnly: boolean, pressed: boolean, disabled: boolean): ViewStyle {
  const color = COLOR[variant];
  const s = SIZE[size];
  const accent = variant === 'accent';
  const solid = variant === 'filled' || accent;
  const pad = accent ? { padding: spacing[3] } : iconOnly ? { padding: s.iconPad } : { paddingVertical: s.y, paddingHorizontal: s.x };
  return {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: accent || (iconOnly && size === 'small') ? radius.full : radius[1],
    ...pad,
    // TODO(디자인): M-16 비활성 색은 임시 (pending.disabled)
    backgroundColor: disabled ? (solid ? pending.disabled.background : 'transparent') : pressed ? color.pressed : color.background,
    ...(variant === 'outline'
      ? { borderWidth: token.border.brand.weight, borderColor: disabled ? pending.disabled.text : token.border.brand.color }
      : null),
    ...(accent && !disabled ? effect.elevation[200] : null),
  } as ViewStyle;
}

export function Button(props: ButtonProps) {
  const { variant = 'filled', size = 'large', onPress, disabled = false, loading = false, stretch, minHeight, forcePressed } = props;
  const iconOnly = props.label === undefined;
  const off = disabled || loading;
  // 불러오는 중에는 색을 그대로 두고 도는 표시만 (흐려지면 '못 누름'으로 보임). TODO(디자인): M-16
  const content = disabled ? pending.disabled.text : COLOR[variant].content;
  const s = SIZE[size];
  // accent 는 피그마에 크기가 하나 (글자 Medium, 높이 44)
  const font = variant === 'accent' ? typography.buttonFont.medium : s.font;
  const side = Math.max(minHeight ?? 0, ICON + 2 * (variant === 'accent' ? spacing[3] : s.iconPad));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={onPress}
      hitSlop={touchSlop(side, iconOnly ? side : undefined)}
      style={({ pressed }) => [boxStyle(variant, size, iconOnly, !off && (pressed || !!forcePressed), disabled), { minHeight }, stretch ? { flex: 1 } : { alignSelf: iconOnly ? 'center' : 'flex-start' }]}>
      {loading ? (
        <View style={{ width: ICON, height: ICON, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="small" color={content} />
        </View>
      ) : props.label === undefined ? (
        <Icon name={props.icon} color={content} />
      ) : props.leftIcon ? (
        <Icon name={props.leftIcon} color={content} />
      ) : null}
      {props.label !== undefined ? (
        // 아이콘이 없어도 버튼 높이가 같도록 최소 높이를 아이콘에 맞춤
        <View style={{ flexShrink: 1, minHeight: ICON, justifyContent: 'center', paddingHorizontal: spacing[1] }}>
          <Text style={[font, { color: content, textAlign: 'center' }]}>{props.label}</Text>
        </View>
      ) : null}
      {props.label !== undefined && props.rightIcon && !loading ? <Icon name={props.rightIcon} color={content} /> : null}
    </Pressable>
  );
}
