// 기록 쪽 훅 — 서버(공식 활동 검색·연락처·정리 확인·흐름 요약) + Supabase 직접(기록 저장·수정, P2-T5a)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { AppError } from '@/api/AppError';
import { countCost } from '@/api/costMeter';
import { SESSION_MODE } from '@/auth/sessionMode';
import { invalidate, queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import type { ExperienceInput } from '@/models';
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

// ── 기록 저장·수정 (P2-T5a) ──
// ⚠️ 다시 시도 0번: NETWORK 여도 자동으로 다시 보내지 않는다. 응답만 끊기고 실제로는 저장됐을 수 있어
// 다시 보내면 경험이 두 개 생긴다 (DB 가 앱이 만든 id 를 안 받음 — 명세_차이 B-03). 화면은 저장 중 버튼도 막는다
export function useCreateExperience() {
  const qc = useQueryClient();
  const { userId } = useSession();
  return useMutation({
    mutationFn: (input: ExperienceInput) => {
      if (!userId) throw new AppError('UNAUTHENTICATED', '로그인 안 됨');
      return repos.archive.createMine({ userId, input });
    },
    retry: 0,
    onSuccess: () => {
      if (SESSION_MODE.kind === 'real') countCost('기록 저장 → 질문 생성 (DB 웹훅)');
      return invalidate.afterExperienceWrite(qc);
    },
  });
}

// 수정: 마지막으로 받은 updated_at 과 같을 때만. 다르면 VERSION_CONFLICT → 화면이 최신 내용을 다시 불러오게
export function useUpdateExperience() {
  const qc = useQueryClient();
  const { userId } = useSession();
  return useMutation({
    mutationFn: (p: { id: string; input: ExperienceInput; lastUpdatedAt: string }) => {
      if (!userId) throw new AppError('UNAUTHENTICATED', '로그인 안 됨');
      return repos.archive.updateMine({ userId, ...p });
    },
    retry: 0,
    onSettled: () => invalidate.afterExperienceWrite(qc),
  });
}
