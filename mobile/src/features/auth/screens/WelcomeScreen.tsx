// /welcome — 시작 view (ROUTING E1). 시안·문구 없음 — 부품만 놓음 (P3 12/31)
import { router } from 'expo-router';

import { SessionPanel } from '@/auth/SessionPanel';
import { BottomCta, Screen, ScreenFooter, ScreenScroll, Stack, Txt } from '@/components';
import { TeamBuildLabel } from '@/features/settings/screens/TeamBuildLabel';

export function WelcomeScreen() {
  return (
    <Screen>
      <ScreenScroll gap={7}>
        {/* TODO(기획): 서비스 이름·소개 문구. TODO(디자인): 시작 화면 시안 (두디) */}
        <Txt variant="heading3B" accessibilityRole="header">기록을 남기면 질문이 생겨요</Txt>
        <TeamBuildLabel />
        {__DEV__ ? (
          <Stack gap={1}>
            <Txt variant="detailB" color="secondary">개발용</Txt>
            <SessionPanel />
          </Stack>
        ) : null}
      </ScreenScroll>
      <ScreenFooter>
        <BottomCta primary={{ label: '로그인·가입', onPress: () => router.push('/login') }} />
      </ScreenFooter>
    </Screen>
  );
}
