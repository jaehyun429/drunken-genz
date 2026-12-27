// 보관소 cursor "created_at|id" (명세_차이 B-01). real·mock 이 같이 쓴다
// ⚠️ created_at 은 DB 가 준 글자 그대로 (예: 2026-12-10T01:02:03.123456+00:00). Date 로 바꾸면 마이크로초가 밀리초로
// 잘려서 쪽 경계에서 행이 겹치거나 빠진다 — B-01 이 막으려던 버그. 이 파일은 글자를 자르거나 바꾸지 않는다
import { AppError } from './AppError';

export type ArchiveCursor = { createdAt: string; id: string };

// Postgres timestamptz 를 PostgREST 가 내보내는 모양 (소수 자리는 0~6자리, 시간대는 Z 또는 ±hh:mm)
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;
const ID = /^[0-9A-Za-z-]+$/;

export function makeArchiveCursor(row: { created_at: string; id: string }): string {
  return `${row.created_at}|${row.id}`;
}

export function parseArchiveCursor(cursor: string): ArchiveCursor {
  const [createdAt, id, ...rest] = cursor.split('|');
  if (rest.length || !createdAt || !id || !TIMESTAMP.test(createdAt) || !ID.test(id)) {
    throw new AppError('VALIDATION_FAILED', '보관소 cursor 모양이 아님', { details: { field: 'cursor' } });
  }
  return { createdAt, id };
}

// PostgREST or=(...) 안의 다음 쪽 조건. 값은 큰따옴표로 감싼다 — 시각의 ':' '.' 은 PostgREST 예약 글자.
// '+' 는 supabase-js 가 URL 에 넣을 때 %2B 로 바꾼다 (archive.test.ts 에서 실제 URL 로 확인)
export function nextPageFilter(c: ArchiveCursor): string {
  return `created_at.lt."${c.createdAt}",and(created_at.eq."${c.createdAt}",id.lt."${c.id}")`;
}
