// 분석 훅. 처음 부르면 서버가 Claude 로 계산해 수십 초 걸릴 수 있음 (💰 처음·다시 분석·새 문장만)
// 응답 버튼은 캐시만 고친다 — POST /analysis 를 다시 부르지 않게 (invalidate 대신 setQueryData)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import type { Analysis, CriteriaFeedback, PatternFeedback } from '@/models';

import { applyCriteria, applyPatternFeedback } from './view';

export function useAnalysis() {
  // 다시 시도 0번: 실패해도 Claude 를 두 번 부르지 않게. 화면의 "다시 시도" 로만
  return useQuery({ queryKey: queryKeys.analysis, queryFn: () => repos.analysis.get(), retry: false });
}

// 다시 분석 (force). 기록이 그대로면 서버가 저장된 결과를 줌
export function useReanalyze() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repos.analysis.get({ force: true }),
    onSuccess: (a) => qc.setQueryData(queryKeys.analysis, a),
  });
}

export function usePatternFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { patternId: string; feedback: PatternFeedback; editedText?: string | null }) => repos.analysis.feedback(input),
    onSuccess: (p) => qc.setQueryData<Analysis>(queryKeys.analysis, (a) => (a ? applyPatternFeedback(a, p) : a)),
  });
}

export function useCriteriaFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { feedback: CriteriaFeedback; editedPrivate?: string | null; editedPublic?: string | null }) => repos.analysis.criteriaFeedback(input),
    onSuccess: (c) => qc.setQueryData<Analysis>(queryKeys.analysis, (a) => (a ? applyCriteria(a, c) : a)),
  });
}

export function useCriteriaRetry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repos.analysis.criteriaRetry(),
    onSuccess: (c) => qc.setQueryData<Analysis>(queryKeys.analysis, (a) => (a ? applyCriteria(a, c) : a)),
  });
}
