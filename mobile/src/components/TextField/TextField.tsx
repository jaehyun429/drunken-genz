// 한 줄 입력 (피그마 Text Field 118:367) — "기록하기의 활동명·역할·장소에 사용하는 한 줄 입력"
// 글자 수(showCount)는 피그마에 여러 줄 칸에만 있어서 같은 모양으로 오른쪽 안에 넣음 (임시, M-16)
import { Text, TextInput, View } from 'react-native';

import { primitive, token, typography } from '@/theme';

import { fieldA11y, fieldBox, FieldFrame, inputText, type FieldProps } from './FieldFrame';
import { countText } from './textLength';
import { inputProps, useFieldInput } from './useFieldInput';

const { spacing } = primitive;
export const FIELD_HEIGHT = 48;

export function TextField(props: FieldProps & { showCount?: boolean }) {
  const { showCount, ...field } = props;
  const { value, maxLength, error, disabled = false } = field;
  const { focused, input } = useFieldInput(field);
  return (
    <FieldFrame {...field} focused={focused}>
      <View style={[fieldBox({ focused, filled: !!value, error: !!error, disabled }), { minHeight: FIELD_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: spacing[2], paddingHorizontal: spacing[3] }]}>
        <TextInput
          autoCorrect={false}
          placeholderTextColor={token.text.secondary}
          {...inputProps(field)}
          {...fieldA11y(field)}
          {...input}
          editable={!disabled}
          style={[inputText(disabled), { flex: 1, minHeight: FIELD_HEIGHT, paddingVertical: 0, paddingHorizontal: 0 }]}
        />
        {showCount && maxLength !== undefined ? <Counter value={value} max={maxLength} /> : null}
      </View>
    </FieldFrame>
  );
}

export function Counter({ value, max }: { value: string; max: number }) {
  const count = countText(value);
  return (
    <Text accessibilityLabel={`${max}자 중 ${count}자`} style={[typography.textFont.detailM, { color: token.text.secondary }]}>
      {`${count} / ${max}`}
    </Text>
  );
}
