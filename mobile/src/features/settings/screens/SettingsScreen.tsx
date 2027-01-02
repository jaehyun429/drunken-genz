// /settings — 설정 view (N7). 로직은 useSettings. 시안 없음 — 부품·토큰으로 (P3 12/31)
import { router, type Href } from 'expo-router';

import { SessionPanel } from '@/auth/SessionPanel';
import { Header, ListRow, Screen, ScreenScroll, Section, Stack, Txt } from '@/components';

import { useSettings } from '../useSettings';

import { TeamBuildLabel } from './TeamBuildLabel';

// 일부러 화면을 깨는 버튼이라 배포 번들에 안 들어가게 __DEV__ 안에서만 require (import 로 바꾸지 않기 — check:secrets 가 검사)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const CrashTest = __DEV__ ? (require('./CrashTest') as typeof import('./CrashTest')).CrashTest : null;

export function SettingsScreen() {
  const a = useSettings();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile' as Href));
  return (
    <Screen>
      <Header title="설정" onBack={back} />
      <ScreenScroll gap={6}>
        <Stack gap={2}>
          {a.menu.map((m) => (
            <ListRow key={m.label} icon={m.icon} title={m.label} accessibilityLabel={m.label} onPress={m.open} />
          ))}
        </Stack>
        {a.policies.length ? (
          <Section title="약관과 정책">
            {a.policies.map((p) => (
              <ListRow key={p.label} title={p.label} accessibilityLabel={`${p.label} 열기`} onPress={p.open} />
            ))}
          </Section>
        ) : null}
        {a.linkError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.linkError}</Txt> : null}
        <Txt variant="detailM" color="secondary">앱 버전 {a.version}</Txt>
        <TeamBuildLabel />
        {__DEV__ ? (
          <Section title="개발용">
            <SessionPanel />
            {CrashTest ? <CrashTest /> : null}
          </Section>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
