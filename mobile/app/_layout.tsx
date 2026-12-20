// 루트 레이아웃 (ROUTING 3장). Provider 를 감싸고, 인증 가드 세 개로 보이는 그룹을 고른다 (원칙 5: 가드는 여기 한 곳)
// 폰트·테마·알림 응답 리스너는 뒤 Task 에서 (P3, P1-T7)
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider, useSession } from '@/auth/session';

export default function RootLayout() {
  // 앱 안의 단 하나의 캐시 (ROADMAP P2). 다시 그려져도 새로 만들지 않게 state 에 둔다
  const [queryClient] = useState(() => new QueryClient());
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <RootStack />
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function RootStack() {
  const { session, profile } = useSession();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={session && !profile}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={session && profile}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      {/* 개발용 갤러리. 프로필이 없을 때는 온보딩만 보여야 해서(ROUTING E2) 숨긴다.
          가드에 막힌 주소는 열 수 있는 화면 중 폴더 이름 알파벳 순 첫 화면으로 가는데, dev 가 onboarding 보다 앞이라
          숨기지 않으면 프로필 없는 사용자가 갤러리로 간다 */}
      <Stack.Protected guard={!session || profile}>
        <Stack.Screen name="dev" />
      </Stack.Protected>
    </Stack>
  );
}
