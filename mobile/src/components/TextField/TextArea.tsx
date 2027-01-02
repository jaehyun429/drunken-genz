// 여러 줄 입력 (피그마 Text Area 122:2868) — "한 줄 메모와 선택 이유를 작성하는 여러 줄 입력". maxLength 가 있으면 글자 수가 오른쪽 아래에
import { useRef, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { primitive, token } from '@/theme';

import { fieldA11y, fieldBox, FieldFrame, inputText, type FieldProps } from './FieldFrame';
import { Counter } from './TextField';
import { inputProps, useFieldInput } from './useFieldInput';

const { spacing } = primitive;
const MIN_HEIGHT = 74;

/** maxHeight = 키보드 위 입력창처럼 자리가 좁을 때만. 넘으면 칸 안에서 스크롤 */
export function TextArea({ minHeight = MIN_HEIGHT, maxHeight, ...field }: FieldProps & { minHeight?: number; maxHeight?: number }) {
  const { value, maxLength, error, disabled = false } = field;
  const { focused, input } = useFieldInput(field);
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <FieldFrame {...field} focused={focused} gap={spacing[2]}>
      {/* 글자 밖 빈 곳(여백·글자 수)을 눌러도 쓰기 시작 */}
      <Pressable
        accessible={false}
        disabled={disabled}
        onPress={() => ref.current?.focus()}
        style={[fieldBox({ focused, filled: !!value, error: !!error, disabled }), { minHeight, justifyContent: 'space-between', gap: spacing[4], padding: spacing[3] }]}>
        <TextInput
          ref={ref}
          autoCorrect={false}
          placeholderTextColor={token.text.secondary}
          {...inputProps(field)}
          {...fieldA11y(field)}
          {...input}
          multiline
          scrollEnabled={maxHeight !== undefined}
          editable={!disabled}
          style={[inputText(disabled), { maxHeight, textAlignVertical: 'top', paddingVertical: 0, paddingHorizontal: 0 }]}
        />
        {maxLength !== undefined ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Counter value={value} max={maxLength} />
          </View>
        ) : null}
      </Pressable>
    </FieldFrame>
  );
}
