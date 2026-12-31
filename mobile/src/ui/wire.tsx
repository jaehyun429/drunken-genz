// 옛 와이어프레임 부품 — 홈(HomeScreen)과 홈의 분석 카드만 씀. 새 화면은 @/components
// TODO(P3): 홈 시안을 입힐 때(M-14 답 온 뒤) 이 파일을 지운다. 여기에 더 넣지 않기
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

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

export function SubLabel({ children }: { children: ReactNode }) {
  return <Text style={{ fontSize: 13, color: WIRE.sub, marginTop: 4 }}>{children}</Text>;
}

export function Hint({ children }: { children: ReactNode }) {
  return <Text style={{ fontSize: 13, color: WIRE.ink }}>{children}</Text>;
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
