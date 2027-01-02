// 내 경험이 닿은 곳 로직 (VAL-01 전체 · VAL-01a 카드 하나, ROUTING 4.7 /reach?experienceId=) — 모양과 분리
// 서버가 아직 없으면(repos.cardHelp.ready false) 부르지 않고 '준비 중' (팀_질문 R-08·S-12)
import { useInfiniteQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams, type Href } from 'expo-router';

import { errorText, isAppError, repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';

// 첫 쪽에 수(도움·질문)와 최근 이유가 같이 옴. 카드 하단(EXP-02a)과 전체 화면이 같은 캐시를 씀
export function useReach(experienceId: string | null) {
  const { userId } = useSession();
  return useInfiniteQuery({
    queryKey: queryKeys.cardHelp.reach(userId ?? '', experienceId),
    queryFn: ({ pageParam }) => repos.cardHelp.reach({ experienceId: experienceId ?? undefined, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.reasons.nextCursor ?? undefined,
    enabled: !!userId && repos.cardHelp.ready,
  });
}

export function useReachScreen() {
  const { experienceId } = useLocalSearchParams<{ experienceId?: string }>();
  const q = useReach(experienceId || null);
  const first = q.data?.pages[0];
  return {
    ready: repos.cardHelp.ready,
    single: !!experienceId,
    loading: repos.cardHelp.ready && q.isPending,
    // 남의 카드·없는 카드 번호로 들어옴
    notMine: isAppError(q.error) && q.error.code === 'NOT_FOUND',
    error: q.error ? errorText(q.error) : null,
    retry: () => void q.refetch(),
    helpedCount: first?.helpedCount ?? 0,
    questionCount: first?.questionCount ?? 0,
    frequent: first?.frequent ?? [],
    reasons: q.data?.pages.flatMap((p) => p.reasons.items) ?? [],
    more: q.hasNextPage ? { label: q.isFetchingNextPage ? '불러오는 중…' : '더 불러오기', busy: q.isFetchingNextPage, onPress: () => void q.fetchNextPage() } : null,
    openAll: () => router.push('/reach' as Href),
    back: () => (router.canGoBack() ? router.back() : router.replace('/profile' as Href)),
  };
}
