// 입력칸 공통 틀: 이름표 + 상자 + 안내·에러 글 (TextField·TextArea·SearchField 가 같이 씀)
// 상자 색: 기본(회색 테두리) → 포커스(파란 바탕) → 채움(파란 테두리). 틀림·못 고침은 피그마에 없어 임시 (M-16)
import type { ReactNode } from 'react';
import { Text, View, type TextInputProps, type ViewStyle } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

const { spacing, radius } = primitive;

export type FieldProps = Omit<TextInputProps, 'style' | 'editable' | 'multiline' | 'value' | 'onChangeText' | 'maxLength'> & {
  value: string;
  onChangeText: (text: string) => void;
  label?: string;
  required?: boolean;
  /** 최대 글자 수 (유니코드 글자 단위). 넘으면 잘린다 */
  maxLength?: number;
  help?: string;
  /** 있으면 틀린 상태 + 이 글을 보여줌 */
  error?: string | null;
  disabled?: boolean;
  /** 갤러리에서 포커스 모양을 보여줄 때만 */
  forceFocused?: boolean;
};

export function fieldBox({ focused, filled, error, disabled }: { focused: boolean; filled: boolean; error: boolean; disabled: boolean }): ViewStyle {
  return {
    borderWidth: token.border.default.weight,
    borderRadius: radius[2],
    borderColor: error ? pending.error.border : disabled ? token.border.default.color : focused || filled ? token.border.brand.color : token.border.default.color,
    backgroundColor: disabled ? pending.disabled.background : focused ? token.field.backgroundFocused : token.field.background,
  };
}

export const inputText = (disabled: boolean) => [typography.textFont.bodyM, { color: disabled ? token.text.secondary : token.text.primary }];

export function FieldFrame({ label, required, help, error, focused, gap = spacing[1], children }: Pick<FieldProps, 'label' | 'required' | 'help' | 'error'> & { focused: boolean; gap?: number; children: ReactNode }) {
  return (
    <View style={{ gap, alignSelf: 'stretch' }}>
      {label ? (
        <Text style={[typography.textFont.bodyB, { color: focused ? token.text.brand : token.text.primary }]}>
          {label}
          {required ? <Text style={{ color: pending.error.text }}> *</Text> : null}
        </Text>
      ) : null}
      {children}
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[typography.textFont.detailM, { color: pending.error.text }]}>{error}</Text>
      ) : help ? (
        <Text style={[typography.textFont.detailM, { color: token.text.secondary }]}>{help}</Text>
      ) : null}
    </View>
  );
}

/** 스크린리더: 이름표를 입력칸 이름으로, 에러·안내를 힌트로 */
export function fieldA11y({ label, required, help, error, disabled, accessibilityLabel }: Pick<FieldProps, 'label' | 'required' | 'help' | 'error' | 'disabled' | 'accessibilityLabel'>) {
  const name = accessibilityLabel ?? label;
  return {
    accessibilityLabel: name && required ? `${name}, 필수` : name,
    accessibilityHint: error || help || undefined,
    accessibilityState: { disabled: !!disabled },
  };
}
