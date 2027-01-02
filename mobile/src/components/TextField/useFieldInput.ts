// 포커스 상태와 글자 수 자르기 (입력칸 셋이 같이 씀)
import { useState } from 'react';

import type { FieldProps } from './FieldFrame';
import { limitText } from './textLength';

export function useFieldInput({ onChangeText, maxLength, onFocus, onBlur, disabled, forceFocused }: FieldProps) {
  const [isFocused, setFocused] = useState(false);
  return {
    focused: !disabled && (isFocused || !!forceFocused),
    input: {
      onChangeText: (text: string) => onChangeText(limitText(text, maxLength)),
      onFocus: ((e) => {
        setFocused(true);
        onFocus?.(e);
      }) as NonNullable<FieldProps['onFocus']>,
      onBlur: ((e) => {
        setFocused(false);
        onBlur?.(e);
      }) as NonNullable<FieldProps['onBlur']>,
    },
  };
}

/** TextInput 으로 그대로 넘길 것만 남기기 */
export function inputProps({ label, required, maxLength, help, error, disabled, forceFocused, onChangeText, onFocus, onBlur, ...rest }: FieldProps) {
  return rest;
}
