// /settings/notifications — 알림 설정 view (N3). 로직은 useNotificationSettingsScreen. 디자인 오면 이 파일만
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, Hint, LinkText, ScreenHeader, SubLabel, WIRE } from '@/ui/wire';

import { useNotificationSettingsScreen } from '../useNotificationSettingsScreen';

import { PermissionNote } from './PermissionNote';

export function NotificationSettingsScreen() {
  const a = useNotificationSettingsScreen();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/settings' as Href));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="알림 설정" onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {a.loading ? <Text>불러오는 중…</Text> : null}
        {a.loadError ? (
          <Box>
            <Hint>{a.loadError}</Hint>
            <LinkText title="다시 시도" onPress={a.retry} />
          </Box>
        ) : null}
        {!a.loading && !a.loadError ? (
          <>
            <PermissionNote status={a.permission} onOpenSettings={a.openPhoneSettings} />
            <Row title="앱 푸시 받기" help="끄면 폰 알림만 안 오고, 알림함에는 쌓여요" on={a.pushEnabled} onChange={a.setPushEnabled} disabled={a.saving} />
            <SubLabel>종류별</SubLabel>
            {a.categories.map((c) => (
              <Row key={c.key} title={c.label} help={c.help} on={c.on} onChange={(on) => a.setCategory(c.key, on)} disabled={a.saving || !a.pushEnabled} />
            ))}
            {a.saveError ? <Hint>{a.saveError}</Hint> : null}
            <SubLabel>진행 중 활동 리마인드</SubLabel>
            {a.remindersLoading ? <Text>불러오는 중…</Text> : null}
            {!a.remindersLoading && !a.reminders.length ? <Text style={{ color: WIRE.sub }}>진행 중인 활동이 없어요</Text> : null}
            {a.reminders.map((r) => (
              <Pressable key={r.id} accessibilityRole="button" onPress={() => a.openReminder(r.id)} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: WIRE.line }}>
                <Text style={{ color: WIRE.ink }}>{r.name}</Text>
                <Text style={{ fontSize: 13, color: WIRE.sub }}>{r.label} ›</Text>
              </Pressable>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ title, help, on, onChange, disabled }: { title: string; help: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: disabled ? WIRE.sub : WIRE.ink }}>{title}</Text>
        {help ? <Text style={{ fontSize: 12, color: WIRE.sub }}>{help}</Text> : null}
      </View>
      <Switch accessibilityLabel={title} value={on} onValueChange={onChange} disabled={disabled} />
    </View>
  );
}
