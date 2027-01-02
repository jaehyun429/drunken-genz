// 공개 카드 훅 (탐색 목록·카드 상세·반응·검색). 화면은 이 훅만 부른다 (ROADMAP P2)
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { invalidate, queryKeys } from '@/api/queryKeys';
import type { CardListParams, SearchParams } from '@/api/repositories';
import { useSession } from '@/auth/session';
import { REACTION_HELPFUL } from '@/constants/choices';
import type { CardHelpReason } from '@/models';

// 탐색 카드 목록. 다음 쪽은 fetchNextPage, 끝이면 hasNextPage false
export function useCardList(params: CardListParams = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.cards.list(params),
    queryFn: ({ pageParam }) => repos.cards.list({ ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useCardDetail(experienceId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.cards.detail(experienceId ?? ''),
    queryFn: () => repos.cards.detail(experienceId!),
    enabled: !!experienceId,
  });
}

export function useReact(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { chip: string; note?: string | null }) => repos.cards.react({ experienceId, ...input }),
    onSuccess: () => invalidate.afterReaction(qc, experienceId),
  });
}

// ── 도움이 됐어요 = 담기 (POL-36) ── Q&A 답변의 👍 는 features/qa useAnswerHelpful
// 담기 서버가 없으면(ready false) 지금처럼 반응만 보낸다
export function useMarkCardHelp(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (repos.cardHelp.ready) await repos.cardHelp.mark(experienceId);
      else await repos.cards.react({ experienceId, chip: REACTION_HELPFUL });
    },
    onSuccess: () => invalidate.afterReaction(qc, experienceId),
  });
}

export function useCancelCardHelp(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repos.cardHelp.cancel(experienceId),
    onSuccess: () => invalidate.afterReaction(qc, experienceId),
  });
}

export function useCardHelpReason(experienceId: string, helped: boolean) {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.cardHelp.reason(userId ?? '', experienceId),
    queryFn: () => repos.cardHelp.reason(experienceId),
    enabled: helped && repos.cardHelp.ready,
  });
}

// ARC-03 도움이 된 경험 (최근에 누른 순)
export function useHelpedCards() {
  const { userId } = useSession();
  return useInfiniteQuery({
    queryKey: queryKeys.cardHelp.list(userId ?? ''),
    queryFn: ({ pageParam }) => repos.cardHelp.list({ cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!userId && repos.cardHelp.ready,
  });
}

export function useSetCardHelpReason(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason: CardHelpReason) => repos.cardHelp.setReason(experienceId, reason),
    onSuccess: () => invalidate.afterReaction(qc, experienceId),
  });
}

// 찾아보기 검색. 빈 검색어면 안 부른다 (2글자 미만은 서버가 빈 결과)
export function useSearch(params: SearchParams) {
  return useQuery({
    queryKey: queryKeys.cards.search(params),
    queryFn: () => repos.cards.search(params),
    enabled: params.q.trim().length > 0,
  });
}
