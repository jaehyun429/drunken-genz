// /settings — 설정 view (N7). 로직은 useSettings. 디자인 오면 이 파일만
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SessionPanel } from '@/auth/SessionPanel';
import { Hint, ScreenHeader, SubLabel, WIRE, WireButton } from '@/ui/wire';

import { useSettings } from '../useSettings';

export function SettingsScreen() {
  const a = useSettings();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile' as Href));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="설정" onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        <Pressable accessibilityRole="button" onPress={a.openNotifications} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: WIRE.line }}>
          <Text style={{ color: WIRE.ink }}>알림 설정 ›</Text>
        </Pressable>
        {/* TODO(기획): 계정 — 탈퇴·이메일 바꾸기·약관·개인정보 처리방침 */}
        <SubLabel>계정</SubLabel>
        {a.signedIn ? <WireButton title={a.signingOut ? '로그아웃하는 중…' : '로그아웃'} kind="secondary" onPress={a.signOut} disabled={a.signingOut} /> : null}
        {a.error ? <Hint>{a.error}</Hint> : null}
        <Text style={{ fontSize: 12, color: WIRE.sub }}>앱 버전 {a.version}</Text>
        {__DEV__ ? (
          <View style={{ marginTop: 24 }}>
            <SubLabel>개발용</SubLabel>
            <SessionPanel />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
