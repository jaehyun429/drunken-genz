// /notifications — 알림함 view (N4). 로직은 useInboxScreen. 시안 없음 — 부품·토큰으로 (P3 12/31)
import { router, type Href } from 'expo-router';

import { Header, Result, Screen, ScreenScroll, Stack, Surface, TextButton, Txt } from '@/components';

import { useInboxScreen } from '../useInboxScreen';

import { DevFakeNotifications } from './DevFakeNotifications';

export function InboxScreen() {
  const a = useInboxScreen();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/' as Href));
  return (
    <Screen>
      <Header
        title="알림"
        onBack={back}
        right={
          <Stack row gap={2} align="center">
            {a.unread ? <TextButton size="small" label="모두 읽음" onPress={a.readAll} disabled={a.writing} /> : null}
            <TextButton size="small" label="설정" onPress={a.openSettings} />
          </Stack>
        }
      />
      <ScreenScroll gap={2} refresh={{ refreshing: a.refreshing, onRefresh: a.refresh }}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.loadError ? <Result type="error" title="알림을 못 불러왔어요" description={a.loadError} action={{ label: '다시 시도', onPress: a.retry }} /> : null}
        {!a.loading && !a.loadError && !a.rows.length ? <Result icon="bell" title="아직 알림이 없어요" description="30일 지난 알림은 지워져요" /> : null}
        {/* 안 읽은 알림 = 파란 바탕 + 굵은 글자 */}
        {a.rows.map(({ item, text, when, opensSomewhere }) => (
          <Surface key={item.id} tone={item.read ? 'default' : 'blue'} gap={1} accessibilityLabel={`${item.read ? '' : '안 읽음, '}${text}, ${when}`} onPress={() => a.open(item)}>
            <Txt variant={item.read ? 'bodyM' : 'bodyB'}>{text}</Txt>
            <Txt variant="detailM" color="secondary">{[when, opensSomewhere ? '자세히 보기' : null].filter(Boolean).join(' · ')}</Txt>
          </Surface>
        ))}
        {a.hasMore ? <TextButton label={a.loadingMore ? '불러오는 중…' : '더 보기'} onPress={a.loadMore} disabled={a.loadingMore} /> : null}
        {a.writeError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.writeError}</Txt> : null}
        {__DEV__ ? (
          <Stack gap={2}>
            {a.rows.length ? <TextButton size="small" label="개발용 · 모두 안 읽음으로 되돌리기" onPress={a.unreadAllDev} disabled={a.writing} /> : null}
            <DevFakeNotifications />
          </Stack>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
