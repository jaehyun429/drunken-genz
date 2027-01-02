// 분석 훅. 처음 부르면 서버가 Claude 로 계산해 수십 초 걸릴 수 있음 (💰 처음·다시 분석·새 문장만)
// 응답 버튼은 캐시만 고친다 — POST /analysis 를 다시 부르지 않게 (invalidate 대신 setQueryData)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import { ANALYSIS_STALE_MS } from '@/constants/limits';
import type { Analysis, CriteriaFeedback, PatternFeedback } from '@/models';

import { applyCriteria, applyPatternFeedback } from './view';

// 홈 카드 미리보기: DB 만 읽음 (Claude 안 부름)
export function useAnalysisPreview() {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.analysisPreview(userId ?? ''),
    queryFn: () => repos.analysis.preview({ userId: userId! }),
    enabled: !!userId,
  });
}

// 문장에 응답하거나 새로 받으면 내보내기·프로필이 읽는 저장된 문장도 새로 (DB 읽기만, POST /analysis 는 안 부름)
const refreshSentence = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ['analysis', 'publicSentence'] });
const refreshPreview = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ['analysis', 'preview'] });

export function useAnalysis() {
  // 다시 시도 0번: 실패해도 Claude 를 두 번 부르지 않게. 화면의 "다시 시도" 로만
  const qc = useQueryClient();
  return useQuery({
    queryKey: queryKeys.analysis,
    // 처음 계산되면 홈 카드도 새로 읽게
    queryFn: async () => {
      const a = await repos.analysis.get();
      void refreshPreview(qc);
      return a;
    },
    retry: false,
    // 화면을 다시 열거나 새로고침할 때마다 POST /analysis 를 또 부르지 않게 (서버도 저장된 결과를 주지만 왕복·💰 카운터)
    staleTime: ANALYSIS_STALE_MS,
  });
}

// 다시 분석 (force). 기록이 그대로면 서버가 저장된 결과를 줌
export function useReanalyze() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repos.analysis.get({ force: true }),
    onSuccess: (a) => (qc.setQueryData(queryKeys.analysis, a), refreshPreview(qc)),
  });
}

export function usePatternFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { patternId: string; feedback: PatternFeedback; editedText?: string | null }) => repos.analysis.feedback(input),
    onSuccess: (p) => (qc.setQueryData<Analysis>(queryKeys.analysis, (a) => (a ? applyPatternFeedback(a, p) : a)), refreshPreview(qc)),
  });
}

export function useCriteriaFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { feedback: CriteriaFeedback; editedPrivate?: string | null; editedPublic?: string | null }) => repos.analysis.criteriaFeedback(input),
    onSuccess: (c) => (qc.setQueryData<Analysis>(queryKeys.analysis, (a) => (a ? applyCriteria(a, c) : a)), refreshSentence(qc)),
  });
}

export function useCriteriaRetry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repos.analysis.criteriaRetry(),
    onSuccess: (c) => (qc.setQueryData<Analysis>(queryKeys.analysis, (a) => (a ? applyCriteria(a, c) : a)), refreshSentence(qc)),
  });
}
