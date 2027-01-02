// 보관소 (P2-T4): 쪽 넘김, 쪽 경계의 같은 시각·마이크로초, "내 것만", cursor 글자 그대로, real 쿼리 모양
import { beforeAll, describe, expect, it } from '@jest/globals';

import { makeArchiveCursor, nextPageFilter, parseArchiveCursor } from './archiveCursor';
import * as fx from './__fixtures__/db';
import { setMockDelay } from './mock';
import { createMockArchiveRepo, timestampMicros } from './mock/archive';
import { createRealArchiveRepo } from './real/archive';
import type { ArchiveRepo } from './repositories';
import { createDbClient, type Db } from './supabase';


beforeAll(() => setMockDelay(0));

const me = 'user-me';

// 쪽을 끝까지 넘겨 id 를 순서대로 모은다
async function walk(repo: ArchiveRepo): Promise<{ ids: string[]; pages: number; cursors: string[] }> {
  const ids: string[] = [];
  const cursors: string[] = [];
  let cursor: string | undefined;
  let pages = 0;
  do {
    const page = await repo.listMine({ userId: me, cursor });
    pages += 1;
    ids.push(...page.items.map((e) => e.id));
    cursor = page.nextCursor ?? undefined;
    if (cursor) cursors.push(cursor);
  } while (cursor && pages < 10);
  return { ids, pages, cursors };
}

const expectedOrder = fx.archiveRows.map((r) => r.id); // fixture 는 이미 created_at desc, id desc 순

describe('보관소 mock — 쪽 넘김', () => {
  it('20개 → 3개 → 끝. 23개가 한 번씩, 순서대로, 남의 행은 없음', async () => {
    const { ids, pages } = await walk(createMockArchiveRepo());
    expect(pages).toBe(2);
    expect(ids).toEqual(expectedOrder);
    expect(new Set(ids).size).toBe(23);
    expect(ids).not.toContain('exp-other');
  });

  it('같은 created_at 두 행이 20·21번째(쪽 경계)에 있어도 빠지지도 겹치지도 않음', async () => {
    const repo = createMockArchiveRepo();
    const first = await repo.listMine({ userId: me });
    expect(first.items.at(-1)?.id).toBe('exp-a21');
    expect(first.nextCursor).toBe(`${fx.SAME_INSTANT}|exp-a21`);
    const second = await repo.listMine({ userId: me, cursor: first.nextCursor! });
    expect(second.items[0].id).toBe('exp-a20');
  });

  it('대조: 안내 문서 예시처럼 created_at 만 cursor 면 exp-a20 이 빠진다 (B-01)', () => {
    const mine = fx.archiveRows;
    const cut = timestampMicros(mine[19].created_at); // 20번째 행의 시각
    const docStyleNext = mine.filter((r) => timestampMicros(r.created_at) < cut).map((r) => r.id);
    expect(docStyleNext).not.toContain('exp-a20');
  });

  it('밀리초까지 같은 두 행(10·11번째)이 쪽 경계여도 cursor 가 마이크로초 글자 그대로라 안 빠짐', async () => {
    const { ids, cursors } = await walk(createMockArchiveRepo(undefined, 10));
    expect(ids).toEqual(expectedOrder);
    // 첫 cursor = 10번째 행. 마이크로초·+00:00 까지 DB 글자 그대로
    expect(cursors[0]).toBe(`${fx.SAME_MS_LATER}|exp-a10`);
  });

  it('대조: cursor 시각을 Date 로 바꾸면(밀리초로 잘림) 11번째 행이 빠진다', async () => {
    const repo = createMockArchiveRepo(undefined, 10);
    const first = await repo.listMine({ userId: me });
    const { createdAt, id } = parseArchiveCursor(first.nextCursor!);
    const truncated = `${new Date(createdAt).toISOString()}|${id}`; // ...03.123Z
    const second = await repo.listMine({ userId: me, cursor: truncated });
    expect(second.items.map((e) => e.id)).not.toContain('exp-a11');
  });

  it('상세: 내 것은 열림, 남의 것·없는 id 는 NOT_FOUND', async () => {
    const repo = createMockArchiveRepo();
    expect((await repo.getMine({ userId: me, id: 'exp-1' })).activityName).toBe('동아리 홍보');
    await expect(repo.getMine({ userId: me, id: 'exp-other' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(repo.getMine({ userId: me, id: 'nope' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('고정·삭제 (ARC-④·⑥, 12/28)', () => {
  it('mock: 고정하면 pinned, 삭제하면 목록에서 빠지고 다시 지우면 NOT_FOUND, 남의 것은 NOT_FOUND', async () => {
    const repo = createMockArchiveRepo();
    await repo.setPinned({ userId: me, id: 'exp-1', pinned: true });
    expect((await repo.getMine({ userId: me, id: 'exp-1' })).pinned).toBe(true);
    await repo.deleteMine({ userId: me, id: 'exp-1' });
    await expect(repo.getMine({ userId: me, id: 'exp-1' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(repo.deleteMine({ userId: me, id: 'exp-1' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(repo.deleteMine({ userId: me, id: 'exp-other' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('real: 내 것만(eq id·user_id), 지운 행이 없으면 NOT_FOUND', async () => {
    const del = fakeDb([{ id: 'exp-1' }]);
    await createRealArchiveRepo(del.db).deleteMine({ userId: me, id: 'exp-1' });
    expect(del.calls).toEqual([['from', 'experience'], ['delete'], ['eq', 'id', 'exp-1'], ['eq', 'user_id', me], ['select', 'id']]);
    await expect(createRealArchiveRepo(fakeDb([]).db).deleteMine({ userId: me, id: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const pin = fakeDb([{ id: 'exp-1' }]);
    await createRealArchiveRepo(pin.db).setPinned({ userId: me, id: 'exp-1', pinned: true });
    expect(pin.calls).toContainEqual(['update', { pinned: true }]);
  });
});

describe('cursor', () => {
  it('글자를 바꾸지 않고 왕복', () => {
    const c = makeArchiveCursor({ created_at: fx.SAME_MS_LATER, id: 'exp-a10' });
    expect(parseArchiveCursor(c)).toEqual({ createdAt: fx.SAME_MS_LATER, id: 'exp-a10' });
  });

  it('모양이 다르면 VALIDATION_FAILED', () => {
    for (const bad of ['', 'abc', '2026-12-10|', '2026-12-10T01:02:03+00:00|a|b', 'not-a-time|exp-1', '2026-12-10T01:02:03+00:00|id,or(x)']) {
      expect(() => parseArchiveCursor(bad)).toThrow(expect.objectContaining({ code: 'VALIDATION_FAILED' }));
    }
  });
});

// 가짜 query builder: 부른 메서드와 인자를 적어 두고, await 하면 정해 둔 행을 돌려준다
function fakeDb(rows: unknown[] | unknown | null) {
  const calls: [string, ...unknown[]][] = [];
  const builder: Record<string, unknown> = {};
  for (const name of ['from', 'select', 'eq', 'or', 'order', 'limit', 'maybeSingle', 'delete', 'update']) {
    builder[name] = (...args: unknown[]) => {
      calls.push([name, ...args]);
      return builder;
    };
  }
  builder.then = (resolve: (v: unknown) => unknown) => resolve({ data: rows, error: null });
  return { db: () => builder as unknown as Db, calls };
}

describe('보관소 real — 쿼리 모양 (DB 안 부름)', () => {
  it('첫 쪽: 내 것만(eq user_id), created_at desc·id desc, 20개, or 없음', async () => {
    const { db, calls } = fakeDb(fx.archiveRows.slice(0, 20));
    const page = await createRealArchiveRepo(db).listMine({ userId: me });
    expect(calls).toEqual([
      ['from', 'experience'],
      ['select', '*'],
      ['eq', 'user_id', me],
      ['order', 'created_at', { ascending: false }],
      ['order', 'id', { ascending: false }],
      ['limit', 20],
    ]);
    // 다음 cursor = 마지막 행의 created_at 글자 그대로 + id
    expect(page.nextCursor).toBe(`${fx.SAME_INSTANT}|exp-a21`);
  });

  it('다음 쪽: or 조건에 시각이 큰따옴표로 글자 그대로 (+00:00·마이크로초 유지)', async () => {
    const { db, calls } = fakeDb(fx.archiveRows.slice(10, 13));
    const page = await createRealArchiveRepo(db).listMine({ userId: me, cursor: `${fx.SAME_MS_LATER}|exp-a10` });
    expect(calls).toContainEqual(['eq', 'user_id', me]);
    expect(calls).toContainEqual([
      'or',
      'created_at.lt."2026-12-10T01:02:03.123456+00:00",and(created_at.eq."2026-12-10T01:02:03.123456+00:00",id.lt."exp-a10")',
    ]);
    expect(page.nextCursor).toBeNull(); // 20개 안 됨 = 끝
  });

  it('상세: id 와 user_id 둘 다 걸고 maybeSingle, 없으면 NOT_FOUND', async () => {
    const found = fakeDb(fx.myExperienceRow);
    expect((await createRealArchiveRepo(found.db).getMine({ userId: me, id: 'exp-1' })).id).toBe('exp-1');
    expect(found.calls).toEqual([
      ['from', 'experience'],
      ['select', '*'],
      ['eq', 'id', 'exp-1'],
      ['eq', 'user_id', me],
      ['maybeSingle'],
    ]);
    await expect(createRealArchiveRepo(fakeDb(null).db).getMine({ userId: me, id: 'exp-other' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('실제 supabase-js 가 만드는 URL: + 가 %2B 로, 서버가 받는 or 값은 + 그대로 (네트워크 안 부름)', () => {
    const db = createDbClient({ url: 'https://example.supabase.co', anonKey: 'sb_publishable_test' });
    const filter = nextPageFilter({ createdAt: fx.SAME_MS_LATER, id: 'exp-a10' });
    const q = db.from('experience').select('*').eq('user_id', me).or(filter);
    const url = (q as unknown as { url: URL }).url;
    expect(url.toString()).toContain('%2B00%3A00');
    expect(url.toString()).not.toMatch(/123456\+00/);
    expect(url.searchParams.get('or')).toBe(`(${filter})`);
    expect(url.searchParams.get('user_id')).toBe(`eq.${me}`);
  });
});

describe('내 경험 가볍게 전부 (3D 탑·알림 설정, 12/29)', () => {
  it('쪽 크기(20)와 상관없이 내 것 전부, 최신순 — 남의 행 없음', async () => {
    const repo = createMockArchiveRepo();
    const brief = await repo.listBrief({ userId: me });
    const { ids } = await walk(createMockArchiveRepo());
    expect(brief.length).toBeGreaterThan(20);
    expect(brief.map((b) => b.id)).toEqual(ids);
    expect(Object.keys(brief[0]).sort()).toEqual(['activityName', 'createdAt', 'genre', 'id', 'periodStart', 'status', 'visibility']);
  });
});
