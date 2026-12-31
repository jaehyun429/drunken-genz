// 루트 레이아웃 (ROUTING 3장). Provider 를 감싸고, 인증 가드 세 개로 보이는 그룹을 고른다 (원칙 5: 가드는 여기 한 곳)
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createQueryClient } from '@/api/queryClient';
import { SessionProvider, useSession } from '@/auth/session';
import { useDraftReminderSync } from '@/features/record/draftReminder';
import { createChannelsIfAllowed } from '@/navigation/androidChannels';
import { useRememberLinkWhileSignedOut } from '@/navigation/linkDestination';
import { useNotificationRouting } from '@/navigation/notificationRouting';
import { useAppFonts } from '@/theme/fonts';

export default function RootLayout() {
  // 앱 안의 단 하나의 캐시 (ROADMAP P2, 기본값은 src/api/queryClient.ts). 다시 그려져도 새로 만들지 않게 state 에 둔다
  const [queryClient] = useState(createQueryClient);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          {/* 앱 바탕이 늘 밝아서(surface/primary) 상태 표시줄 글자는 어둡게 */}
          <StatusBar barStyle="dark-content" />
          <RootStack />
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function RootStack() {
  const { session, profile, status, error, retryProfileCheck } = useSession();
  const fontsReady = useAppFonts();
  // 알림을 누르면 ROUTING 5장대로 이동. 로그인 전이면 목적지를 기억했다가 (app) 가드를 통과한 뒤
  useNotificationRouting(session && profile);
  // "쓰다 만 기록" 2일째 로컬 알림 예약 맞추기
  useDraftReminderSync();
  // 안드로이드 알림 채널 6개 (P1-T7b). 권한이 이미 있을 때만 — 채널을 만들면 안드로이드가 권한을 묻기 때문 (CLAUDE.md 11장)
  useEffect(() => {
    void createChannelsIfAllowed();
  }, []);
  // 로그아웃 상태에서 들어온 링크는 기억했다가 로그인 뒤 그 주소로 (ROUTING 6장, 꺼내는 곳은 useNotificationRouting)
  useRememberLinkWhileSignedOut(status);
  // 저장된 세션 확인 중(real 만)엔 가드를 정하지 않는다 — 정해지기 전에 Stack 을 그리면 들어온 주소를 잃는다 (ROUTING 6장)
  // 글꼴도 같이 기다린다 — 기본 글꼴로 먼저 그렸다가 바뀌며 깜빡이지 않게 (P3-T2)
  if (status === 'loading' || !fontsReady) return <SessionLoading />;
  // 로그인은 됐는데 profile 을 못 읽음(오프라인 등) → 온보딩으로 보내지 않고 다시 시도 (P6 12/29, ROUTING 6장)
  if (status === 'profileUnknown') return <ProfileCheckFailed error={error} onRetry={retryProfileCheck} />;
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

// 디자인 없음 (P3). 보통 1초 안쪽
function SessionLoading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>로그인 확인 중…</Text>
    </View>
  );
}

// 로그인은 됐는데 profile 을 못 읽음 (오프라인·서버 문제). 주소는 그대로 두고 다시 시도만 (가드를 정하지 않음)
function ProfileCheckFailed({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 16, fontWeight: '600' }}>연결을 확인해 주세요</Text>
      <Text style={{ color: '#666', textAlign: 'center' }}>내 정보를 불러오지 못했어요. 인터넷에 연결된 뒤 다시 시도해 주세요</Text>
      {__DEV__ && error ? <Text style={{ fontSize: 12, color: '#999', textAlign: 'center' }}>{error}</Text> : null}
      <Pressable accessibilityRole="button" onPress={onRetry} style={{ paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, borderWidth: 1, borderColor: '#999' }}>
        <Text>다시 시도</Text>
      </Pressable>
    </View>
  );
}
