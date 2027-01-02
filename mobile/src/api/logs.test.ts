// 회차 기록 (REC-09·09a, 12/28): 내 것만 최신순, 앱 id 로 insert, 같은 id 다시 보내면(23505) 성공, 끝난 활동(42501)은 FORBIDDEN
import { describe, expect, it } from '@jest/globals';

import { toLogWrite } from './dbMappers';
import { createRealLogRepo } from './real/logs';
import type { Db } from './supabase';

function fakeDb(result: { data?: unknown; error?: unknown }) {
  const calls: [string, ...unknown[]][] = [];
  const b: Record<string, unknown> = {};
  for (const n of ['from', 'select', 'eq', 'order', 'insert']) {
    b[n] = (...args: unknown[]) => {
      calls.push([n, ...args]);
      return b;
    };
  }
  b.then = (resolve: (v: unknown) => unknown) => resolve({ data: result.data ?? null, error: result.error ?? null });
  return { db: () => b as unknown as Db, calls };
}

const input = { logDate: '2026-12-28', didChips: ['현장 운영'], customChips: [], situationChips: [' 연락 차질 ', '연락 차질'], emotionChips: ['힘들었다'], oneLiner: '  ' };

describe('회차 기록', () => {
  it('쓰기 칸: 앱 id·날짜·칩 정리·빈 한 줄은 null', () => {
    expect(toLogWrite('log-uuid', 'exp-2', input)).toEqual({ id: 'log-uuid', experience_id: 'exp-2', log_date: '2026-12-28', situation_chips: ['연락 차질'], emotion_chips: ['힘들었다'], one_liner: null });
  });

  it('목록: 내 것만(eq user_id), 날짜 최신순', async () => {
    const f = fakeDb({ data: [] });
    await createRealLogRepo(f.db).listMine({ userId: 'me', experienceId: 'exp-2' });
    expect(f.calls).toContainEqual(['eq', 'user_id', 'me']);
    expect(f.calls).toContainEqual(['order', 'log_date', { ascending: false }]);
  });

  it('같은 id 다시 보냄(23505) = 성공, 끝난 활동(42501) = FORBIDDEN', async () => {
    await expect(createRealLogRepo(fakeDb({ error: { code: '23505', message: 'duplicate key value violates unique constraint "experience_log_pkey"' } }).db, true).createMine({ userId: 'me', id: 'x', experienceId: 'e', input })).resolves.toBeUndefined();
    await expect(createRealLogRepo(fakeDb({ error: { code: '42501', message: 'new row violates row-level security policy' } }).db, true).createMine({ userId: 'me', id: 'x', experienceId: 'e', input })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('DB 가 바뀔 때까지 real 저장은 막힘 — DB 에 아무것도 안 보냄 (B-14)', async () => {
    const f = fakeDb({});
    const repo = createRealLogRepo(f.db);
    expect(repo.saveReady).toBe(false);
    await expect(repo.createMine({ userId: 'me', id: 'x', experienceId: 'e', input })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(f.calls).toEqual([]);
  });
});
