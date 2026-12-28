// 홈 분석 카드 로직 (HOME-01 · ROUTING F6). 저장된 분석만 읽음 — 이 카드 때문에 Claude 가 불리지 않는다
// 기록 3개 미만이면 잠김 (누를 곳 없음, ROUTING 8장 미결: 그땐 분석으로 가는 길이 없음)
import { router, type Href } from 'expo-router';

import { ANALYSIS_MIN_RECORDS } from '@/constants/limits';

import { useAnalysisPreview } from './hooks';

export type AnalysisCardState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'locked'; recordCount: number; need: number }
  | { kind: 'ready'; line: string | null; reaskCount: number };

export function analysisCardState(q: ReturnType<typeof useAnalysisPreview>): AnalysisCardState {
  if (q.isError) return { kind: 'error' };
  if (!q.data) return { kind: 'loading' };
  const p = q.data;
  if (p.locked) return { kind: 'locked', recordCount: p.recordCount, need: ANALYSIS_MIN_RECORDS - p.recordCount };
  // 저장된 분석이 없으면 미리보기 없이 "분석 보러 가기"만
  return { kind: 'ready', line: p.analyzed ? p.topPattern : null, reaskCount: p.analyzed ? p.reaskCount : 0 };
}

export function useAnalysisCard() {
  const preview = useAnalysisPreview();
  return {
    state: analysisCardState(preview),
    open: () => router.push('/analysis' as Href),
    retry: () => preview.refetch(),
  };
}
