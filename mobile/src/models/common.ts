// 앱 모델 공통 (ROADMAP P2-T1). 화면은 서버 모양(snake_case)이 아니라 이 모델만 쓴다 — 바꾸는 곳은 src/api/mappers.ts 한 곳
// 날짜는 ISO 문자열 그대로 (TanStack Query 캐시에 그대로 들어가게 Date 로 안 바꿈)

// cursor 목록 (탐색·관련 경험·검색). nextCursor 가 null 이면 끝
export type Page<T> = { items: T[]; nextCursor: string | null };

// 기간 (월 "2026-03"). hidden = 흐리기로 숨김 (API 명세 0번 PublicCard)
export type Period = { start: string | null; end: string | null; hidden: boolean };

// 서버가 처음 보는 enum 값을 보내면 'unknown' (응답 호환 규칙: 앱은 모르는 값이면 기본 처리).
// 기본 처리가 칸마다 달라서(질문 type 은 숨김, Q&A status 는 대기처럼) 값을 하나로 고르지 않고 화면이 정한다
export type OrUnknown<T> = T | 'unknown';

// field 는 경고에 찍을 칸 이름 (예: 'CardQa.status'). 모르는 값이면 __DEV__ 에서만 console.warn (RULES: 기본값 + 경고 로그)
export function pickEnum<T extends string>(value: unknown, allowed: readonly T[], field: string): OrUnknown<T> {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) return value as T;
  if (__DEV__) console.warn(`[모르는 enum] ${field} = ${JSON.stringify(value)} (아는 값: ${allowed.join(', ')})`);
  return 'unknown';
}
