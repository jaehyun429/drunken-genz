// 질문 훅 (관련 경험·다시 만들기·더 적어보기). 질문 목록(DB)은 Supabase 초대 후 (P2-T6)
import { useInfiniteQuery, useMutation } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import type { RelatedParams } from '@/api/repositories';

// 관련 경험. 0개면 화면이 "새 경험 생기면 알려드릴까요?" (notify_on_related 는 DB, P2-T6)
export function useRelated(params: Omit<RelatedParams, 'cursor'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.related.list(params),
    queryFn: ({ pageParam }) => repos.cards.related({ ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!params.questionId,
  });
}

// 429 QUESTION_REGEN_LIMIT 은 error.details.limit·window_hours 로 안내
export function useRegenerate() {
  return useMutation({ mutationFn: (experienceId: string) => repos.questions.regenerate(experienceId) });
}

export function useRetryQuestions() {
  return useMutation({ mutationFn: (experienceId: string) => repos.questions.retry(experienceId) });
}

export function useAnswerWriteMore(questionId: string) {
  return useMutation({ mutationFn: (text: string) => repos.questions.answer(questionId, text) });
}
