// 기록 화면 와이어프레임 부품 (지은님 프로토타입 REC-01~07 모양, 12/27). 회색조만 — 색·글꼴·아이콘은 디자인(P3)이 오면 이 파일만 바꾼다
// 루트 CLAUDE.md 13장 "디자인 안 나온 화면은 레이아웃만". 다른 화면에서 쓰지 않는다 (P3 부품이 따로 생김)
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

// TODO(P3): 디자인 토큰으로
export const WIRE = {
  ink: '#1F1F23',
  sub: '#6B6B73',
  line: '#C9C9CF',
  soft: '#F2F2F4',
  fill: '#3F3F46',
  white: '#FFFFFF',
  gap: 8,
} as const;

export function Chip({ label, selected, onPress, disabled }: { label: string; selected?: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: selected ? WIRE.fill : WIRE.line,
        backgroundColor: selected ? WIRE.fill : WIRE.white,
        opacity: disabled ? 0.4 : 1,
      }}>
      <Text style={{ color: selected ? WIRE.white : WIRE.ink, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function ChipWrap({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: WIRE.gap }}>{children}</View>;
}

export function Section({ title, required, help, children }: { title: string; required?: boolean; help?: string; children?: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 16, fontWeight: '600', color: WIRE.ink }}>
        {title}
        {required ? ' *' : ''}
      </Text>
      {help ? <Text style={{ fontSize: 13, color: WIRE.sub }}>{help}</Text> : null}
      {children}
    </View>
  );
}

export function SubLabel({ children }: { children: ReactNode }) {
  return <Text style={{ fontSize: 13, color: WIRE.sub, marginTop: 4 }}>{children}</Text>;
}

export function Field(props: TextInputProps & { invalid?: boolean }) {
  const { invalid, style, ...rest } = props;
  return (
    <TextInput
      autoCorrect={false}
      placeholderTextColor={WIRE.sub}
      {...rest}
      style={[
        {
          borderWidth: 1,
          borderColor: invalid ? WIRE.ink : WIRE.line,
          borderRadius: 8,
          paddingHorizontal: 14,
          paddingVertical: 12,
          fontSize: 16,
          color: WIRE.ink,
          backgroundColor: props.editable === false ? WIRE.soft : WIRE.white,
        },
        style,
      ]}
    />
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <Text style={{ fontSize: 13, color: WIRE.ink }}>{children}</Text>;
}

export function Panel({ children }: { children: ReactNode }) {
  return <View style={{ backgroundColor: WIRE.soft, borderRadius: 10, padding: 12, gap: 8 }}>{children}</View>;
}

// 위쪽 회색 태그 줄 (지금까지 고른 것)
export function TagBar({ title, tags }: { title?: string; tags: string[] }) {
  const shown = tags.filter(Boolean);
  if (!shown.length) return null;
  return (
    <View style={{ gap: 6 }}>
      {title ? <Text style={{ fontSize: 15, fontWeight: '600', color: WIRE.ink }}>{title}</Text> : null}
      <View style={{ backgroundColor: WIRE.soft, borderRadius: 10, padding: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {shown.map((t) => (
          <Text key={t} style={{ backgroundColor: '#E2E2E6', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, fontSize: 13, color: WIRE.ink }}>
            {t}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function WireButton({ title, onPress, disabled, kind = 'primary' }: { title: string; onPress: () => void; disabled?: boolean; kind?: 'primary' | 'secondary' }) {
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={{
        flex: 1,
        alignItems: 'center',
        paddingVertical: 14,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: primary ? WIRE.fill : WIRE.line,
        backgroundColor: primary ? WIRE.fill : WIRE.white,
        opacity: disabled ? 0.35 : 1,
      }}>
      <Text style={{ color: primary ? WIRE.white : WIRE.ink, fontSize: 16, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  );
}

// 잠깐 떴다 사라지는 안내 (REC-04 4개째 누를 때). key 가 바뀔 때마다 다시 뜸
export function Toast({ text, showKey }: { text: string; showKey: number }) {
  const [visibleKey, setVisibleKey] = useState(0);
  useEffect(() => {
    if (!showKey) return;
    const show = setTimeout(() => setVisibleKey(showKey), 0);
    const hide = setTimeout(() => setVisibleKey(0), 2500);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [showKey]);
  if (!visibleKey) return null;
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: WIRE.ink, borderRadius: 8, padding: 14 }}>
      <Text style={{ color: WIRE.white, fontSize: 14 }}>{text}</Text>
    </View>
  );
}
