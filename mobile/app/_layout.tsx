// 루트 레이아웃 (ROUTING 3장). Provider 를 감싸고, 인증 가드 세 개로 보이는 그룹을 고른다 (원칙 5: 가드는 여기 한 곳)
// 폰트·테마는 P3
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createQueryClient } from '@/api/queryClient';
import { SessionProvider, useSession } from '@/auth/session';
import { useDraftReminderSync } from '@/features/record/draftReminder';
import { createChannelsIfAllowed } from '@/navigation/androidChannels';
import { useNotificationRouting } from '@/navigation/notificationRouting';

export default function RootLayout() {
  // 앱 안의 단 하나의 캐시 (ROADMAP P2, 기본값은 src/api/queryClient.ts). 다시 그려져도 새로 만들지 않게 state 에 둔다
  const [queryClient] = useState(createQueryClient);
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
  // 알림을 누르면 ROUTING 5장대로 이동. 로그인 전이면 목적지를 기억했다가 (app) 가드를 통과한 뒤
  useNotificationRouting(session && profile);
  // "쓰다 만 기록" 2일째 로컬 알림 예약 맞추기
  useDraftReminderSync();
  // 안드로이드 알림 채널 6개 (P1-T7b). 권한이 이미 있을 때만 — 채널을 만들면 안드로이드가 권한을 묻기 때문 (CLAUDE.md 11장)
  useEffect(() => {
    void createChannelsIfAllowed();
  }, []);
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
