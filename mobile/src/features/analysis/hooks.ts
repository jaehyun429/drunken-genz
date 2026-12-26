// 분석 훅. 처음 부르면 서버가 LLM 계산을 돌려 몇 초 걸릴 수 있음
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { invalidate, queryKeys } from '@/api/queryKeys';
import type { PatternFeedback } from '@/models';

export function useAnalysis() {
  return useQuery({ queryKey: queryKeys.analysis, queryFn: () => repos.analysis.get() });
}

export function usePatternFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { patternId: string; feedback: PatternFeedback; editedText?: string | null }) =>
      repos.analysis.feedback(input),
    onSuccess: () => invalidate.afterPatternFeedback(qc),
  });
}
