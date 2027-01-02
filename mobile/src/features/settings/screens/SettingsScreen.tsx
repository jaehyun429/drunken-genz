// /settings — 설정 view (N7). 로직은 useSettings. 시안 없음 — 부품·토큰으로 (P3 12/31)
import { router, type Href } from 'expo-router';

import { SessionPanel } from '@/auth/SessionPanel';
import { ButtonRow, Header, ListRow, Screen, ScreenScroll, Section, Txt } from '@/components';

import { useSettings } from '../useSettings';
import { CrashTest } from './CrashTest';

export function SettingsScreen() {
  const a = useSettings();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile' as Href));
  return (
    <Screen>
      <Header title="설정" onBack={back} />
      <ScreenScroll gap={6}>
        <ListRow icon="bell" title="알림 설정" accessibilityLabel="알림 설정" onPress={a.openNotifications} />
        {/* TODO(기획): 계정 — 탈퇴·이메일 바꾸기·약관·개인정보 처리방침 */}
        <Section title="계정">
          {a.signedIn ? <ButtonRow secondary={{ label: a.signingOut ? '로그아웃하는 중…' : '로그아웃', disabled: a.signingOut, onPress: a.signOut }} /> : null}
          {a.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.error}</Txt> : null}
          <Txt variant="detailM" color="secondary">앱 버전 {a.version}</Txt>
        </Section>
        {__DEV__ ? (
          <Section title="개발용">
            <SessionPanel />
            <CrashTest />
          </Section>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
