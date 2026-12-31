// /settings/notifications — 알림 설정 view (N3). 로직은 useNotificationSettingsScreen. 시안 없음 — 부품·토큰으로 (P3 12/31)
import { router, type Href } from 'expo-router';

import { Header, ListRow, Result, Screen, ScreenScroll, Section, ToggleRow, Txt } from '@/components';

import { useNotificationSettingsScreen } from '../useNotificationSettingsScreen';

import { PermissionNote } from './PermissionNote';

export function NotificationSettingsScreen() {
  const a = useNotificationSettingsScreen();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/settings' as Href));
  return (
    <Screen>
      <Header title="알림 설정" onBack={back} />
      <ScreenScroll gap={5}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.loadError ? <Result type="error" title="알림 설정을 못 불러왔어요" description={a.loadError} action={{ label: '다시 시도', onPress: a.retry }} /> : null}
        {!a.loading && !a.loadError ? (
          <>
            <PermissionNote status={a.permission} onOpenSettings={a.openPhoneSettings} />
            <ToggleRow label="앱 푸시 받기" sub="끄면 폰 알림만 안 오고, 알림함에는 쌓여요" value={a.pushEnabled} onChange={a.setPushEnabled} disabled={a.saving} />
            <Section title="종류별">
              {a.categories.map((c) => (
                <ToggleRow key={c.key} label={c.label} sub={c.help || undefined} value={c.on} onChange={(on) => a.setCategory(c.key, on)} disabled={a.saving || !a.pushEnabled} />
              ))}
              {a.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.saveError}</Txt> : null}
            </Section>
            <Section title="진행 중 활동 리마인드">
              {a.remindersLoading ? <Txt color="secondary">불러오는 중…</Txt> : null}
              {!a.remindersLoading && !a.reminders.length ? <Txt color="secondary">진행 중인 활동이 없어요</Txt> : null}
              {a.reminders.map((r) => (
                <ListRow key={r.id} title={r.name} detail={r.label} accessibilityLabel={`${r.name}, ${r.label}`} onPress={() => a.openReminder(r.id)} />
              ))}
            </Section>
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
