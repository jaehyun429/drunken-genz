// 회차 기록 검사 (결정표 2, B-14): 한 일 필수 · 상황 필수("특별한 일 없었어요" 포함) · 감정 선택 · 한 줄 선택. 순수 함수 — logFields.test.ts
// 한 일·상황 규칙은 처음 기록과 같음 (fields.ts didProblem·situationProblem)
import type { Genre } from '@/constants/choices';
import { LOG_EMOTION_MAX, LOG_ONE_LINER_MAX } from '@/constants/limits';
import { cleanChips, didProblem, situationProblem } from '@/features/record/fields';
import type { ExperienceLogInput } from '@/models';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function logProblems(f: ExperienceLogInput, genre: Genre | null): string[] {
  return [
    DATE.test(f.logDate) ? null : '날짜는 2026-12-28 처럼',
    didProblem(f.didChips, f.customChips),
    situationProblem(genre, f.situationChips),
    cleanChips(f.emotionChips).length > LOG_EMOTION_MAX ? `감정 ${LOG_EMOTION_MAX}개까지` : null,
    [...f.oneLiner.trim()].length > LOG_ONE_LINER_MAX ? `한 줄 ${LOG_ONE_LINER_MAX}자 이하` : null,
  ].filter((p): p is string => !!p);
}
