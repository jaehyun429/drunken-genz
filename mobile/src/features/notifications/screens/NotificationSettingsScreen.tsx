// /settings/notifications — 알림 설정 view (N3). 로직은 useNotificationSettingsScreen. 시안 NOTI-02 (01/02). 방해 금지 시간은 안 만듦(11/24 회의), 증빙은 숨김
import { router, type Href } from 'expo-router';
import { Fragment } from 'react';

import { Header, ListRow, Result, Screen, ScreenScroll, Section, Stack, Surface, TextButton, ToggleRow, Txt } from '@/components';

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
            {a.phoneOff ? (
              <Surface tone="blue" gap={1}>
                <Txt variant="bodyB" accessibilityLiveRegion="polite">기기 알림이 꺼져 있어요</Txt>
                <Txt variant="detailM" color="secondary">켜야 폰으로 알림이 와요. 알림함에는 그대로 쌓여요</Txt>
                <TextButton label="기기 알림 켜기" showChevron onPress={a.turnOnPhone} />
              </Surface>
            ) : (
              <PermissionNote status={a.permission} onOpenSettings={a.openPhoneSettings} />
            )}
            <ToggleRow label="앱 푸시 전체" sub="꺼도 알림함에는 쌓여요" value={a.pushEnabled} onChange={a.setPushEnabled} disabled={a.saving} />
            <Section title="알림 종류">
              {a.categories.map((c) => (
                <Fragment key={c.key}>
                  <ToggleRow label={c.label} sub={c.help || undefined} value={c.on} onChange={(on) => a.setCategory(c.key, on)} disabled={a.saving || !a.pushEnabled} />
                  {c.key === 'reminder' ? (
                    <Stack gap={2}>
                      {a.remindersLoading ? <Txt variant="detailM" color="secondary">불러오는 중…</Txt> : null}
                      {!a.remindersLoading && !a.reminders.length ? <Txt variant="detailM" color="secondary">진행 중인 활동이 없어요</Txt> : null}
                      {a.reminders.map((r) => (
                        <ListRow key={r.id} title={r.name} detail={r.label} accessibilityLabel={`${r.name}, ${r.label}`} onPress={() => a.openReminder(r.id)} />
                      ))}
                    </Stack>
                  ) : null}
                </Fragment>
              ))}
              {a.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.saveError}</Txt> : null}
            </Section>
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
