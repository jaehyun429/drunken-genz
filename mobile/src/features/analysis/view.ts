// 분석 화면이 쓰는 순수 함수 (ANA-01, 기능명세서 15장 · API 명세 POST /analysis). 화면 모양과 상관없이 테스트
import { ANALYSIS_CRITERIA_RETRY_PER_DAY, ANALYSIS_EDIT_MAX, ANALYSIS_PATTERNS_SHOWN } from '@/constants/limits';
import type { Analysis, Criteria, Pattern } from '@/models';

// 고친 문장이 있으면 그걸 먼저 (text 는 AI 원래 문장)
export const patternText = (p: Pattern) => p.editedText ?? p.text;

// 처음 3개, 더보기로 서버가 준 것 전부(최대 5) — 자르는 건 앱 (API 명세 v0.3.3)
export function visiblePatterns(patterns: Pattern[], showAll: boolean): { shown: Pattern[]; hiddenCount: number } {
  const shown = showAll ? patterns : patterns.slice(0, ANALYSIS_PATTERNS_SHOWN);
  return { shown, hiddenCount: patterns.length - shown.length };
}

// 다시 묻는 카드 글자 (15장). null 이면 다시 묻는 카드가 아님
export function reaskLabel(p: Pattern): string | null {
  if (p.reask === 'more_evidence') return '기록이 늘었어요. 다시 확인해볼까요?';
  if (p.reask === 'repeated') return `새 기록 ${p.reaskNewCount ?? 0}개에서도 이런 선택이 보여요`;
  return null;
}

// 응답한 상태 글자. 다시 묻는 카드면 버튼을 다시 띄우므로 상태 대신 질문
export function feedbackLabel(p: Pattern): string | null {
  if (p.reask) return null;
  if (p.feedback === 'yes') return '맞아요로 남겼어요';
  if (p.feedback === 'edit') return '고쳐서 남겼어요';
  if (p.feedback === 'later') return '확인 중';
  return null;
}

// "수정할게요" 글자 검사 1~60자 (서버도 같게 막음 → VALIDATION_FAILED)
export function editProblem(text: string): string | null {
  const t = text.trim();
  if (!t) return '고칠 문장을 적어 주세요';
  if (t.length > ANALYSIS_EDIT_MAX) return `${ANALYSIS_EDIT_MAX}자까지 적을 수 있어요`;
  return null;
}

// 응답 뒤 캐시 고치기 — 다시 POST /analysis 를 부르지 않게. "아니에요"(hidden)면 목록에서 바로 뺌
export function applyPatternFeedback(a: Analysis, updated: Pattern): Analysis {
  const patterns = updated.hidden ? a.patterns.filter((p) => p.id !== updated.id) : a.patterns.map((p) => (p.id === updated.id ? { ...updated, hidden: false } : p));
  return { ...a, patterns, reaskCount: patterns.filter((p) => p.reask).length };
}

export const applyCriteria = (a: Analysis, criteria: Criteria): Analysis => ({ ...a, criteria });

// 선택 기준 문장 — 고친 문장 먼저. 둘 다 없으면 문장 없음
export function criteriaTexts(c: Criteria): { private: string | null; public: string | null; exists: boolean } {
  const priv = c.editedPrivate ?? c.private;
  const pub = c.editedPublic ?? c.public;
  return { private: priv, public: pub, exists: c.private != null || c.public != null };
}

export function criteriaStatus(c: Criteria): string | null {
  if (c.reask) return '근거가 늘었어요. 다시 확인해볼까요?';
  if (c.feedback === 'yes') return '맞아요로 남겼어요 · 내 경험의 내 분석에 보여요';
  if (c.feedback === 'edit') return '고쳐서 남겼어요 · 내 경험의 내 분석에 보여요';
  if (c.feedback === 'later') return '확인 중';
  return null;
}

// '새 문장 1/3' (ANA-01-④): 오늘 쓴 횟수 / 하루 횟수
export const criteriaRetryLabel = (c: Criteria) => `새 문장 ${ANALYSIS_CRITERIA_RETRY_PER_DAY - c.retryLeft}/${ANALYSIS_CRITERIA_RETRY_PER_DAY}`;

// AI 사용 범위 (ANA-01-① 배너 · ANA-01a-① 자세히, POL-07). 서버 입력과 같게 (API 명세 POST /analysis '모델 입력')
export const AI_SCOPE = {
  summary: (recordCount: number) => `AI는 내 기록 ${recordCount}개와 내가 답한 질문만 읽었어요`,
  used: ['기록의 버블·한 줄·원문', '회차 기록', '내가 답한 질문 (더 적어보기·이미 해봤어요)'],
  unused: ['다른 사람의 반응', 'Q&A (내가 쓴 질문·답변도)', '담기만 한 질문'],
};
