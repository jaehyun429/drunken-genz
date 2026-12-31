// 화면 바탕 + 스크롤 + 아래 고정 줄. 좌우 여백 16 은 피그마 화면(390 안에 358)에서
import type { ReactNode, Ref } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { pending, primitive, token } from '@/theme';

import type { Space } from './Stack';

const { spacing } = primitive;

export function Screen({ edges = ['top', 'bottom'], children }: { edges?: readonly Edge[]; children: ReactNode }) {
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: token.surface.primary }}>
      {/* 키보드가 입력칸·아래 버튼을 가리지 않게. 안드로이드도 화면 끝까지 그리는 방식(edge-to-edge)이라 창이 저절로 줄지 않음 (12/31 에뮬레이터 확인) */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type ScrollProps = { gap?: Space; scrollRef?: Ref<ScrollViewInstance>; /** 아래로 당겨 새로고침 */ refresh?: { refreshing: boolean; onRefresh: () => void }; children: ReactNode };

export function ScreenScroll({ gap = 4, scrollRef, refresh, children }: ScrollProps) {
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={refresh ? <RefreshControl {...refresh} /> : undefined}
      contentContainerStyle={{ gap: spacing[gap], paddingHorizontal: spacing[4], paddingTop: spacing[4], paddingBottom: spacing[7] }}>
      {children}
    </ScrollView>
  );
}

/** 화면 맨 아래 고정된 곳 (버튼 줄 + 안내). 위에 얇은 선 */
export function ScreenFooter({ children }: { children: ReactNode }) {
  return <View style={{ gap: spacing[2], paddingVertical: spacing[2], borderTopWidth: token.border.default.weight, borderColor: pending.divider }}>{children}</View>;
}

/** 좌우 16 여백만 (고정 줄 안의 안내 글, 스크롤 밖 칩 줄) */
export function Gutter({ gap = 1, children }: { gap?: Space; children: ReactNode }) {
  return <View style={{ gap: spacing[gap], paddingHorizontal: spacing[4] }}>{children}</View>;
}
