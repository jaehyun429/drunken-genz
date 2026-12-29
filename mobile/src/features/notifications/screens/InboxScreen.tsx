// /notifications — 알림함 view (N4). 로직은 useInboxScreen. 디자인 오면 이 파일만
import { router, type Href } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, Hint, LinkText, ScreenHeader, WIRE } from '@/ui/wire';

import { useInboxScreen } from '../useInboxScreen';

import { DevFakeNotifications } from './DevFakeNotifications';

export function InboxScreen() {
  const a = useInboxScreen();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/' as Href));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="알림" onBack={back} right={a.unread ? <LinkText title="모두 읽음" onPress={a.readAll} disabled={a.writing} /> : undefined} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={a.refreshing} onRefresh={a.refresh} />}>
        {a.loading ? <Text>불러오는 중…</Text> : null}
        {a.loadError ? (
          <Box>
            <Hint>{a.loadError}</Hint>
            <LinkText title="다시 시도" onPress={a.retry} />
          </Box>
        ) : null}
        {!a.loading && !a.loadError && !a.rows.length ? <Text style={{ color: WIRE.sub }}>아직 알림이 없어요 (30일 지난 알림은 지워져요)</Text> : null}
        {a.rows.map(({ item, text, when, opensSomewhere }) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`${item.read ? '' : '안 읽음, '}${text}`}
            onPress={() => a.open(item)}
            style={{ flexDirection: 'row', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderColor: WIRE.line }}
          >
            <Text style={{ width: 10, color: WIRE.ink }}>{item.read ? '' : '●'}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: WIRE.ink, fontWeight: item.read ? '400' : '700' }}>{text}</Text>
              <Text style={{ fontSize: 12, color: WIRE.sub }}>
                {when}
                {opensSomewhere ? ' ›' : ''}
              </Text>
            </View>
          </Pressable>
        ))}
        {a.hasMore ? <LinkText title={a.loadingMore ? '불러오는 중…' : '더 보기'} onPress={a.loadMore} disabled={a.loadingMore} /> : null}
        {a.writeError ? <Hint>{a.writeError}</Hint> : null}
        {__DEV__ ? (
          <View style={{ marginTop: 24, gap: 8 }}>
            {a.rows.length ? <LinkText title="개발용 · 모두 안 읽음으로 되돌리기" onPress={a.unreadAllDev} disabled={a.writing} /> : null}
            <DevFakeNotifications />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
