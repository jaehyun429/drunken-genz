// /settings — 설정 view (N7). 로직은 useSettings. 시안 없음 — 부품·토큰으로 (P3 12/31)
import { router, type Href } from 'expo-router';

import { SessionPanel } from '@/auth/SessionPanel';
import { ButtonRow, Header, ListRow, Screen, ScreenScroll, Section, Txt } from '@/components';

import { useSettings } from '../useSettings';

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
        <ListRow icon="bell" title="알림 설정" accessibilityLabel="알림 설정" onPress={a.openNotifications} />
        {a.policies.length ? (
          <Section title="약관과 정책">
            {a.policies.map((p) => (
              <ListRow key={p.label} title={p.label} accessibilityLabel={`${p.label} 열기`} onPress={p.open} />
            ))}
          </Section>
        ) : null}
        {a.linkError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.linkError}</Txt> : null}
        {/* TODO(기획): 계정 — 이메일 바꾸기 */}
        <Section title="계정">
          {a.signedIn ? <ButtonRow secondary={{ label: a.signingOut ? '로그아웃하는 중…' : '로그아웃', disabled: a.signingOut, onPress: a.signOut }} /> : null}
          {a.canDeleteAccount ? <ListRow title="계정 삭제" detail="삭제를 요청하는 페이지가 열려요" accessibilityLabel="계정 삭제" onPress={() => !a.deleting && a.deleteAccount()} /> : null}
          {a.deleteError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.deleteError}</Txt> : null}
          {a.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.error}</Txt> : null}
          <Txt variant="detailM" color="secondary">앱 버전 {a.version}</Txt>
        </Section>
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
