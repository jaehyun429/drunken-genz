import { describe, expect, it } from '@jest/globals';

import { toAnalysis } from '@/api/mappers';
import * as fx from '@/api/__fixtures__/server';

import { AI_SCOPE, criteriaRetryLabel, applyCriteria, applyPatternFeedback, criteriaStatus, criteriaTexts, editProblem, feedbackLabel, patternText, reaskLabel, visiblePatterns } from './view';

const a = toAnalysis(fx.analysisOut);
const [p1, p2] = a.patterns;

describe('분석 화면 순수 함수 (ANA-01)', () => {
  it('고친 문장을 먼저, 처음 3개만', () => {
    expect(patternText({ ...p1, editedText: '고친 문장이에요.' })).toBe('고친 문장이에요.');
    const five = Array.from({ length: 5 }, (_, i) => ({ ...p1, id: `p${i}` }));
    expect(visiblePatterns(five, false)).toMatchObject({ hiddenCount: 2 });
    expect(visiblePatterns(five, true).shown).toHaveLength(5);
  });

  it('다시 묻는 카드 글자·응답 상태', () => {
    expect(reaskLabel(p2)).toBe('새 기록 2개에서도 이런 선택이 보여요');
    expect(reaskLabel({ ...p1, reask: 'more_evidence' })).toBe('기록이 늘었어요. 다시 확인해볼까요?');
    expect(reaskLabel(p1)).toBeNull();
    expect(feedbackLabel({ ...p1, feedback: 'later' })).toBe('확인 중');
    expect(feedbackLabel({ ...p2, feedback: 'later' })).toBeNull(); // 다시 묻는 중이면 버튼
  });

  it('수정할게요 1~60자', () => {
    expect(editProblem('  ')).not.toBeNull();
    expect(editProblem('가'.repeat(61))).not.toBeNull();
    expect(editProblem('가'.repeat(60))).toBeNull();
  });

  it('응답 뒤 캐시: 아니에요면 빼고, reaskCount 다시 셈', () => {
    expect(a.reaskCount).toBe(1);
    const hidden = applyPatternFeedback(a, { ...p2, feedback: 'no', hidden: true });
    expect(hidden.patterns.map((p) => p.id)).toEqual(['pattern-1']);
    expect(hidden.reaskCount).toBe(0);
    const yes = applyPatternFeedback(a, { ...p1, feedback: 'yes' });
    expect(yes.patterns[0].feedback).toBe('yes');
    expect(yes.patterns).toHaveLength(2);
  });

  it('선택 기준 문장: 고친 것 먼저, 없으면 칸 없음', () => {
    expect(criteriaTexts(a.criteria).exists).toBe(true);
    expect(criteriaTexts({ ...a.criteria, editedPublic: '고친 공개용이에요.' }).public).toBe('고친 공개용이에요.');
    expect(criteriaTexts(toAnalysis(fx.analysisLocked).criteria).exists).toBe(false);
    expect(criteriaStatus({ ...a.criteria, feedback: 'yes' })).toContain('내 경험');
    expect(applyCriteria(a, { ...a.criteria, retryLeft: 0 }).criteria.retryLeft).toBe(0);
  });

  it('새 문장 횟수·AI 사용 범위 글', () => {
    expect(criteriaRetryLabel({ ...a.criteria, retryLeft: 2 })).toBe('새 문장 1/3');
    expect(AI_SCOPE.summary(6)).toContain('6개');
    expect(AI_SCOPE.unused.join()).toContain('Q&A');
  });
});
