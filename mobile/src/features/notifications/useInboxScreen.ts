// /notifications 알림함 로직 (N4) — 모양과 분리 (ROADMAP 2.9)
// 누르면: 안 읽었으면 읽음 → deeplink.ts 표대로 이동 (푸시를 눌렀을 때와 같은 규칙 한 곳). 갈 곳이 알림함 자신이면 읽음만
import { router, type Href } from 'expo-router';

import { errorText } from '@/api';
import type { InboxItem } from '@/models';
import { hrefForNotification } from '@/navigation/deeplink';

import { useInbox, useSetRead } from './inboxHooks';
import { inboxText, timeAgo } from './inboxText';

const INBOX = '/notifications';

export function useInboxScreen() {
  const inbox = useInbox();
  const setRead = useSetRead();
  const items = (inbox.data?.pages ?? []).flatMap((p) => p.items);
  // "N분 전" 기준 = 마지막으로 불러온 시각 (렌더 중 Date.now() 를 안 부르려고)
  const now = inbox.dataUpdatedAt;

  function open(n: InboxItem) {
    if (!n.read) setRead.mutate({ ids: [n.id], read: true });
    const href = hrefForNotification({ notification_id: n.id, type: n.type, payload: n.payload });
    if (href !== INBOX) router.push(href as Href);
  }

  return {
    loading: inbox.isPending,
    loadError: inbox.error ? errorText(inbox.error) : null,
    retry: () => void inbox.refetch(),
    refreshing: inbox.isRefetching && !inbox.isFetchingNextPage,
    refresh: () => void inbox.refetch(),
    rows: items.map((n) => ({ item: n, text: inboxText(n), when: timeAgo(n.createdAt, now), opensSomewhere: hrefForNotification({ type: n.type, payload: n.payload }) !== INBOX })),
    unread: items.filter((n) => !n.read).length,
    open,
    openSettings: () => router.push('/settings/notifications' as Href),
    readAll: () => setRead.mutate({ read: true }),
    // 개발용: 확인 뒤 원래대로 (안 읽음으로)
    unreadAllDev: () => setRead.mutate({ ids: items.map((n) => n.id), read: false }),
    writing: setRead.isPending,
    writeError: setRead.error ? errorText(setRead.error) : null,
    hasMore: !!inbox.hasNextPage,
    loadingMore: inbox.isFetchingNextPage,
    loadMore: () => void inbox.fetchNextPage(),
  };
}
