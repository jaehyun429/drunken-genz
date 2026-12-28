// 홈 분석 카드: 저장된 분석만 읽어 잠김·한 줄·다시 확인 수 (Claude 안 부름)
import { describe, expect, it } from '@jest/globals';

import { toAnalysisPreview } from '@/api/dbMappers';

import { analysisCardState } from './useAnalysisCard';

const row = (text: string, evidence: number, extra: Partial<{ edited_text: string | null; hidden: boolean; excluded: boolean; reask: string | null }> = {}) => ({
  text,
  edited_text: null,
  hidden: false,
  excluded: false,
  reask: null,
  evidence: Array.from({ length: evidence }, () => ({})),
  ...extra,
});
const q = (data: unknown, isError = false) => ({ data, isError }) as never;

describe('홈 분석 카드 (HOME-01)', () => {
  it('근거 많은 순 첫 패턴, 고친 문장 먼저, 숨김·영구 제외는 뺌', () => {
    const p = toAnalysisPreview({
      recordCount: 6,
      analyzed: true,
      patterns: [row('적은 근거', 2), row('많은 근거', 4, { edited_text: '고친 문장이에요.' }), row('제외', 9, { excluded: true }), row('다시', 3, { reask: 'repeated' })],
    });
    expect(p).toEqual({ recordCount: 6, locked: false, analyzed: true, topPattern: '고친 문장이에요.', reaskCount: 1 });
  });

  it('기록 3개 미만이면 잠김, 저장된 분석이 없으면 한 줄 없이 "보러 가기"만', () => {
    const locked = toAnalysisPreview({ recordCount: 2, analyzed: true, patterns: [row('a', 2)] });
    expect(analysisCardState(q(locked))).toEqual({ kind: 'locked', recordCount: 2, need: 1 });
    const none = toAnalysisPreview({ recordCount: 4, analyzed: false, patterns: [] });
    expect(analysisCardState(q(none))).toEqual({ kind: 'ready', line: null, reaskCount: 0 });
    expect(analysisCardState(q(undefined, true))).toEqual({ kind: 'error' });
    expect(analysisCardState(q(undefined))).toEqual({ kind: 'loading' });
  });
});
