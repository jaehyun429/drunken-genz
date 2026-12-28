// 공개 카드 글자 만들기 (탐색·관련 경험·카드 상세가 같이 씀). 순수 함수 — format.test.ts
import type { Card, Period } from '@/models';

const MONTH = /^(\d{4})-(\d{2})$/;

// { start: '2025-10', end: '2025-12' } → "2025.10~12". 흐리기로 숨겼으면 null (CLAUDE.md 8장)
export function cardPeriodLabel(p: Period): string | null {
  if (p.hidden || !p.start) return null;
  const s = MONTH.exec(p.start);
  if (!s) return null;
  const start = `${s[1]}.${s[2]}`;
  const e = p.end ? MONTH.exec(p.end) : null;
  if (!e) return `${start}~`;
  if (p.end === p.start) return start; // 한 달짜리 — "2026.05~05" 대신 "2026.05" (12/28 에뮬레이터)
  return e[1] === s[1] ? `${start}~${e[2]}` : `${start}~${e[1]}.${e[2]}`;
}

// 제목 아래 한 줄: "2025.10~12 · 팀장 · 인증된 활동" (EXP-01-④)
export function cardMetaLine(card: Card): string {
  return [cardPeriodLabel(card.period), card.role, card.official?.verified ? '인증된 활동' : null].filter(Boolean).join(' · ');
}

// 조건 jsonb { scale: ['6~15명'], ... } → 글자 목록 (EXP-02-② 태그 요약). 모양이 다른 값은 뺌
export function conditionChips(conditions: Record<string, unknown>): string[] {
  return Object.values(conditions).flatMap((v) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : typeof v === 'string' ? [v] : []));
}
