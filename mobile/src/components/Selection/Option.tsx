// 체크박스·라디오 (피그마 Checkbox 118:393 "복수 선택" · Radio 118:402 "하나를 선택"). 표시 20 + 글자, 줄 높이 44
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { Icon } from '../Icon/Icon';
import { TOUCH_MIN } from '../touch';

const { spacing, radius } = primitive;
const MARK = 20;
const DOT = 10;

export type OptionProps = {
  label: string;
  /** 글자 아래 작은 설명 (피그마에 없음, 임시) */
  sub?: string;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

function OptionRow({ label, sub, selected = false, onPress, disabled = false, accessibilityLabel, role, mark }: OptionProps & { role: 'checkbox' | 'radio'; mark: ReactNode }) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? (sub ? `${label}, ${sub}` : label)}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: TOUCH_MIN, flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
      {mark}
      <View style={{ flexShrink: 1, gap: spacing.half }}>
        <Text style={[typography.textFont.bodyM, { color: disabled ? pending.disabled.text : token.text.primary }]}>{label}</Text>
        {sub ? <Text style={[typography.textFont.detailM, { color: disabled ? pending.disabled.text : token.text.secondary }]}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

const markBox = { width: MARK, height: MARK, alignItems: 'center', justifyContent: 'center', borderWidth: token.border.default.weight } as const;

// TODO(디자인): M-16 비활성은 임시
export function Checkbox(props: OptionProps) {
  const fill = props.disabled ? pending.disabled.background : props.selected ? token.button.primary : token.surface.primary;
  const border = props.selected && !props.disabled ? token.button.primary : token.border.default.color;
  return (
    <OptionRow
      {...props}
      role="checkbox"
      mark={
        <View style={[markBox, { borderRadius: pending.checkboxRadius, borderColor: border, backgroundColor: fill }]}>
          {props.selected ? <Icon name="check" color={props.disabled ? pending.disabled.text : token.icon.contrast} /> : null}
        </View>
      }
    />
  );
}

export function Radio(props: OptionProps) {
  const color = props.disabled ? pending.disabled.text : token.button.primary;
  return (
    <OptionRow
      {...props}
      role="radio"
      mark={
        <View style={[markBox, { borderRadius: radius.full, borderColor: props.selected ? color : token.border.default.color, backgroundColor: props.disabled ? pending.disabled.background : token.surface.primary }]}>
          {props.selected ? <View testID="radio-dot" style={{ width: DOT, height: DOT, borderRadius: radius.full, backgroundColor: color }} /> : null}
        </View>
      }
    />
  );
}
