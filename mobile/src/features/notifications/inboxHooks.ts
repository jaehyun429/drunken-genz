// 알림함 훅 (N4). Supabase 직접, Claude 안 부름
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';

export function useInbox() {
  const { userId } = useSession();
  return useInfiniteQuery({
    queryKey: queryKeys.inbox.list(userId ?? ''),
    queryFn: ({ pageParam }) => repos.inbox.list({ userId: userId!, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!userId,
  });
}

// 안 읽은 수 (홈 종 배지 — N6 에서 붙임)
export function useUnreadCount() {
  const { userId } = useSession();
  return useQuery({ queryKey: queryKeys.inbox.unread(userId ?? ''), queryFn: () => repos.inbox.unreadCount(userId!), enabled: !!userId });
}

export function refreshInbox(qc: QueryClient) {
  return qc.invalidateQueries({ queryKey: queryKeys.inbox.all });
}

// ids 를 읽음으로 (없으면 전부). read=false 는 개발용 되돌리기
export function useSetRead() {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { ids?: string[]; read: boolean }) => repos.inbox.setRead({ userId: userId!, ...input }),
    onSettled: () => refreshInbox(qc),
  });
}
