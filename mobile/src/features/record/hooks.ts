// 기록 쪽 서버 훅 (공식 활동 검색·연락처·정리 확인·흐름 요약). 기록 저장(DB)은 Supabase 초대 후 (P2-T5)
import { useMutation, useQuery } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { ACTIVITY_SEARCH_MIN_CHARS } from '@/constants/limits';

// 2글자부터 (띄어쓰기 빼고). 0.3초 기다리기(debounce)는 화면 입력 쪽에서 (P4)
export function useActivitySearch(q: string) {
  const ready = q.replace(/\s+/g, '').length >= ACTIVITY_SEARCH_MIN_CHARS;
  return useQuery({ queryKey: queryKeys.activities(q), queryFn: () => repos.activities.search(q), enabled: ready });
}

export function usePiiCheck() {
  return useMutation({ mutationFn: (text: string) => repos.pii.check(text) });
}

// 실패(AI_UNAVAILABLE)면 화면이 건너뜀 — 다시 시도 안 함 (queryClient 기본값: NETWORK 만)
export function useSummarize(experienceId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.recordAi.summarize(experienceId ?? ''),
    queryFn: () => repos.recordAi.summarize(experienceId!),
    enabled: !!experienceId,
  });
}

export function useFlowSummary(experienceId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.recordAi.flowSummary(experienceId ?? ''),
    queryFn: () => repos.recordAi.flowSummary(experienceId!),
    enabled: !!experienceId,
  });
}
