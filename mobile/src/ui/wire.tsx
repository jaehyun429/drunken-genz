// 와이어프레임 부품 (지은님 프로토타입 기록 REC·탐색 EXP 모양, 12/27). 회색조만 — 색·글꼴·아이콘은 디자인(P3)이 오면 이 파일만 바꾼다
// 루트 CLAUDE.md 13장 "디자인 안 나온 화면은 레이아웃만". P3 부품(CLAUDE_DESIGN)이 오면 이 파일을 대신한다
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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

// 화면 위 줄: ← 제목 (오른쪽 글자·버튼)
export function ScreenHeader({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 }}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={onBack} hitSlop={12}>
          <Text style={{ fontSize: 22, color: WIRE.ink }}>←</Text>
        </Pressable>
      ) : null}
      <Text style={{ flex: 1, fontSize: 20, fontWeight: '700', color: WIRE.ink }} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

// 아래에서 올라오는 시트 (프로토타입 모달). 디자인 오면 바텀시트 부품으로
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="닫기" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} />
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: WIRE.white, borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '85%' }}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: WIRE.line }} />
          <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '700', color: WIRE.ink }}>
            {title}
          </Text>
          {children}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// 하나 고르기 줄 (라디오)
export function RadioRow({ title, sub, selected, onPress }: { title: string; sub?: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={title}
      onPress={onPress}
      style={{ borderWidth: selected ? 2 : 1, borderColor: selected ? WIRE.ink : WIRE.line, borderRadius: 10, padding: 14, gap: 4 }}>
      <Text style={{ fontSize: 16, color: WIRE.ink }}>
        {selected ? '● ' : '○ '}
        {title}
      </Text>
      {sub ? <Text style={{ fontSize: 13, color: WIRE.sub }}>{sub}</Text> : null}
    </Pressable>
  );
}

// 작은 테두리 글자표 (질문 유형 "해볼 것", "인증된 활동")
export function TypeTag({ label }: { label: string }) {
  return (
    <Text style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: WIRE.sub, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2, fontSize: 13, color: WIRE.ink }}>
      {label}
    </Text>
  );
}

// 테두리 상자
export function Box({ children, soft }: { children: ReactNode; soft?: boolean }) {
  return (
    <View style={{ borderWidth: soft ? 0 : 1, borderColor: WIRE.line, backgroundColor: soft ? WIRE.soft : WIRE.white, borderRadius: 12, padding: 14, gap: 10 }}>
      {children}
    </View>
  );
}

// 밑줄 없는 글자 버튼 ("관련 경험 더보기 ›")
export function LinkText({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={onPress} hitSlop={8} style={{ opacity: disabled ? 0.4 : 1 }}>
      <Text style={{ fontSize: 14, color: WIRE.sub }}>{title}</Text>
    </Pressable>
  );
}
