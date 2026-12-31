// 검색 입력 (피그마 Search Field 118:332) — "공식 활동의 검색어를 입력하고 지우는 필드". 글자가 있으면 지우기(×)
import { TextInput, View } from 'react-native';

import { primitive, token } from '@/theme';

import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { fieldA11y, fieldBox, FieldFrame, inputText, type FieldProps } from './FieldFrame';
import { FIELD_HEIGHT } from './TextField';
import { inputProps, useFieldInput } from './useFieldInput';

const { spacing } = primitive;

export function SearchField(field: FieldProps) {
  const { value, error, disabled = false, onChangeText } = field;
  const { focused, input } = useFieldInput(field);
  return (
    <FieldFrame {...field} focused={focused}>
      <View style={[fieldBox({ focused, filled: !!value, error: !!error, disabled }), { minHeight: FIELD_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: spacing[2], paddingHorizontal: spacing[3] }]}>
        <Icon name="search" size={32} color={token.icon.secondary} />
        <TextInput
          autoCorrect={false}
          returnKeyType="search"
          placeholderTextColor={token.text.secondary}
          {...inputProps(field)}
          {...fieldA11y(field)}
          {...input}
          editable={!disabled}
          style={[inputText(disabled), { flex: 1, minHeight: FIELD_HEIGHT, paddingVertical: 0, paddingHorizontal: 0 }]}
        />
        {value && !disabled ? <Button variant="clear" size="small" icon="close" accessibilityLabel="검색어 지우기" onPress={() => onChangeText('')} /> : null}
      </View>
    </FieldFrame>
  );
}
