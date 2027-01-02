// 질문 훅 (질문 목록·관련 경험·다시 만들기·더 적어보기). 질문 목록은 Supabase 직접 (P2-T6)
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { repos } from '@/api';
import { invalidate, queryKeys } from '@/api/queryKeys';
import type { RelatedParams } from '@/api/repositories';
import { useSession } from '@/auth/session';
import { QUESTION_POLL_INTERVAL_MS, QUESTION_POLL_MAX_MS } from '@/constants/limits';

import type { QuestionPatch } from '@/models';

import { questionState } from './state';

// 한 경험의 질문 + 상태. 준비 중이면 3초마다 다시 읽고, 2분 넘으면 그만 (서버가 꺼져 pending 에 멈출 수 있음)
// 화면이 안 보이면(다른 화면 위에 덮이거나 떠남) 안 읽고, 다시 보이면 2분을 새로 셈. 읽기는 Claude 안 부름
export function useExperienceQuestions(experienceId: string | undefined) {
  const { userId } = useSession();
  const focused = useIsFocused();
  // 2분을 새로 세는 단위: 화면에 다시 들어올 때(focusEpoch) · 다시 만들기 뒤(round) · 다른 경험
  const [focusEpoch, setFocusEpoch] = useState(0);
  const [round, setRound] = useState(0);
  const [expiredKey, setExpiredKey] = useState<string | null>(null);
  const key = `${experienceId}:${focusEpoch}:${round}`;
  const pollExpired = expiredKey === key;

  useFocusEffect(useCallback(() => setFocusEpoch((n) => n + 1), []));
  useEffect(() => {
    if (!focused) return;
    const timer = setTimeout(() => setExpiredKey(key), QUESTION_POLL_MAX_MS);
    return () => clearTimeout(timer);
  }, [focused, key]);

  const query = useQuery({
    queryKey: queryKeys.myQuestions.forExperience(userId ?? '', experienceId ?? ''),
    queryFn: () => repos.myQuestions.forExperience({ userId: userId!, experienceId: experienceId! }),
    enabled: !!userId && !!experienceId,
    refetchInterval: (q) => {
      const data = q.state.data;
      if (!focused || pollExpired || !data) return false;
      return questionState(data, q.state.dataUpdatedAt, false).poll ? QUESTION_POLL_INTERVAL_MS : false;
    },
  });
  // "지금"은 마지막으로 읽은 시각 (렌더 중 Date.now() 대신). 다시 읽을 때마다 앞으로 감
  const state = query.data ? questionState(query.data, query.dataUpdatedAt, pollExpired) : null;
  // 다시 만들기·다시 시도가 받아진 뒤 부름 → 2분을 새로
  const restartPolling = useCallback(() => setRound((r) => r + 1), []);
  return { query, state, restartPolling };
}

// 관련 경험. 0개면 화면이 "새 경험 생기면 알려드릴까요?" (notify_on_related 는 DB, P2-T6)
export function useRelated(params: Omit<RelatedParams, 'cursor'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.related.list(params),
    queryFn: ({ pageParam }) => repos.cards.related({ ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!params.questionId,
    // 자동 다시 시도 안 함 — 한 번에 최대 60초라 기다림이 길어지고, 서버는 끊겨도 계산을 끝내 캐시함. 화면의 "다시 시도"로
    retry: false,
  });
}

// 💰 Claude 를 부름. 429 QUESTION_REGEN_LIMIT 은 error.details.limit·window_hours 로 안내
// 다시 시도 0번 (자동으로 다시 보내면 Claude 를 또 부를 수 있음)
export function useRegenerate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (experienceId: string) => repos.questions.regenerate(experienceId),
    retry: 0,
    onSuccess: () => invalidate.afterQuestionBatch(qc),
  });
}

// 💰 connection 실패 batch 만. batch 가 없으면 404 NOT_FOUND (→ 화면이 "질문 만들기"로)
export function useRetryQuestions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (experienceId: string) => repos.questions.retry(experienceId),
    retry: 0,
    onSuccess: () => invalidate.afterQuestionBatch(qc),
  });
}

export function useAnswerWriteMore(questionId: string) {
  const qc = useQueryClient();
  // 홈 '더 적어보기'·질문 하나 캐시도 같이 (myQuestions.all 아래)
  return useMutation({ mutationFn: (text: string) => repos.questions.answer(questionId, text), onSuccess: () => invalidate.afterQuestionBatch(qc) });
}

// 질문 하나 (EXP-01d 관련 경험 더보기). Supabase 직접, Claude 안 부름
export function useMyQuestion(id: string | undefined) {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.myQuestions.one(userId ?? '', id ?? ''),
    queryFn: () => repos.myQuestions.getOne({ userId: userId!, id: id! }),
    enabled: !!userId && !!id,
  });
}

// 담은 질문 수 (EXP-01a)
export function useSavedQuestionCount() {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.myQuestions.savedCount(userId ?? ''),
    queryFn: () => repos.myQuestions.savedCount({ userId: userId! }),
    enabled: !!userId,
  });
}

// 담기·메모·해봤어요 연결·알림 (EXP-01a·b·c). DB update — Claude 안 부름. 20개 넘으면 QUESTION_SAVE_LIMIT
export function useUpdateQuestion() {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; patch: QuestionPatch }) => repos.myQuestions.update({ userId: userId!, ...input }),
    onSuccess: () => invalidate.afterQuestionBatch(qc),
  });
}
