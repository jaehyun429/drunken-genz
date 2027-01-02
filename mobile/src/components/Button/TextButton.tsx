// 글자 버튼 (피그마 Text Button 119:404) — "자세히 보기, 건너뛰기 등 본문과 함께 놓는 보조 액션"
import { Pressable, Text } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { Icon } from '../Icon/Icon';
import { touchSlop } from '../touch';

const HEIGHT = 36;

type Props = { label: string; onPress: () => void; showChevron?: boolean; disabled?: boolean; accessibilityLabel?: string; /** small = 안내 글 옆 작은 글자 (피그마에 크기는 하나, 임시 M-16) */ size?: 'medium' | 'small' };

export function TextButton({ label, onPress, showChevron = false, disabled = false, accessibilityLabel, size = 'medium' }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={touchSlop(HEIGHT)}
      style={{ minHeight: HEIGHT, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: primitive.spacing[1] }}>
      {/* TODO(디자인): M-16 눌림·비활성 색은 임시 */}
      {({ pressed }) => {
        const color = disabled ? pending.disabled.text : pressed ? token.text.secondary : token.text.primary;
        return (
          <>
            <Text style={[size === 'small' ? typography.textFont.detailB : typography.buttonFont.medium, { flexShrink: 1, color }]}>{label}</Text>
            {showChevron ? <Icon name="chevron-right" color={color} /> : null}
          </>
        );
      }}
    </Pressable>
  );
}
