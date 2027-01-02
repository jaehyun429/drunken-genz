// 기록 저장·수정 (P2-T5a): 앱이 쓸 수 있는 칸만, 버전 확인, 다시 시도 안 함
import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { SessionProvider } from '@/auth/session';
import { useCreateExperience } from '@/features/record/hooks';
import type { ExperienceInput } from '@/models';

import { repos } from '.';
import { toExperienceWrite } from './dbMappers';
import { setMockArchiveScenario, setMockDelay } from './mock';
import { createMockArchiveRepo } from './mock/archive';
import { createRealArchiveRepo } from './real/archive';
import type { Db } from './supabase';

beforeAll(() => setMockDelay(0));
afterEach(() => setMockArchiveScenario('normal'));

const me = 'user-me';
const input: ExperienceInput = {
  status: 'done',
  activityName: '  대학 축제  ',
  officialActivityId: null,
  officialPeriod: null,
  genre: '행사 운영',
  type: null,
  role: '부스 운영',
  periodStart: '2026-03',
  periodEnd: '',
  place: ' ',
  didChips: ['부스 운영', ' 부스 운영 ', '일정 관리'],
  didNotes: { '부스 운영': ' 줄을 줄였다 ', '고르지 않은 칩': '버려짐', '일정 관리': '  ', '직접 쓴 일': '내가 쓴 보강' },
  customChips: [' 직접 쓴 일 ', '부스 운영'],
  conditions: { scale: ['2~5명'], method: [] },
  situationChips: [],
  situationNotes: {},
  emotionChips: ['뿌듯함'],
  oneLiner: '',
};

// db/000_soyun_record.sql 의 grant insert/update (experience) 칸 목록을 그대로 읽는다 — DB 권한이 바뀌면 이 테스트가 깨진다
// (앱 tsconfig 에 node 타입이 없어 fs·path 는 jest 로 꺼낸다. jest 는 mobile/ 에서 돈다)
const fs = jest.requireActual<{ readFileSync: (path: string, encoding: 'utf8') => string }>('fs');
const path = jest.requireActual<{ resolve: (...parts: string[]) => string }>('path');
function grantedColumns(kind: 'insert' | 'update'): string[] {
  const sql = fs.readFileSync(path.resolve('..', 'db', '000_soyun_record.sql'), 'utf8');
  const m = new RegExp(`grant ${kind} \\(([^)]*)\\) on experience to authenticated`).exec(sql);
  if (!m) throw new Error(`grant ${kind} 줄을 못 찾음`);
  return m[1].split(',').map((c) => c.trim());
}

describe('DB 로 보내는 칸', () => {
  it('앱이 쓸 수 있는 칸(grant insert·update)만 — user_id·id·visibility 등은 안 보냄', () => {
    const keys = Object.keys(toExperienceWrite(input));
    for (const k of keys) {
      expect(grantedColumns('insert')).toContain(k);
      expect(grantedColumns('update')).toContain(k);
    }
    for (const never of ['id', 'user_id', 'visibility', 'published_at', 'published_snapshot', 'masked', 'embedding', 'accept_questions']) {
      expect(keys).not.toContain(never);
    }
  });

  it('공백 정리, 빈 글은 null, 같은 칩 하나로, 보강은 고른 칩 것만', () => {
    expect(toExperienceWrite(input)).toMatchObject({
      activity_name: '대학 축제',
      period_end: null,
      place: null,
      one_liner: null,
      did_chips: ['부스 운영', '일정 관리'],
      did_notes: { '부스 운영': '줄을 줄였다', '직접 쓴 일': '내가 쓴 보강' },
      // 직접 입력 칩: 공백 정리, 목록 칩과 같은 글자는 빼고 (두 번 세지 않게)
      custom_chips: ['직접 쓴 일'],
      conditions: { scale: ['2~5명'] },
    });
  });
});

describe('mock 저장·수정', () => {
  it('저장하면 보관소 맨 위, 시각은 PostgREST 모양(소수 6자리 +00:00)', async () => {
    const repo = createMockArchiveRepo();
    const saved = await repo.createMine({ userId: me, input });
    expect(saved.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}\+00:00$/);
    expect((await repo.listMine({ userId: me })).items[0].id).toBe(saved.id);
  });

  it('수정: 받은 updated_at 이면 통과(새 updated_at), 오래된 값·남의 것이면 VERSION_CONFLICT', async () => {
    const repo = createMockArchiveRepo();
    const saved = await repo.createMine({ userId: me, input });
    const edited = await repo.updateMine({ userId: me, id: saved.id, input: { ...input, role: '총괄' }, lastUpdatedAt: saved.updatedAt });
    expect(edited.role).toBe('총괄');
    expect(edited.updatedAt).not.toBe(saved.updatedAt);
    await expect(repo.updateMine({ userId: me, id: saved.id, input, lastUpdatedAt: saved.updatedAt })).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
    });
    await expect(repo.updateMine({ userId: 'user-2', id: edited.id, input, lastUpdatedAt: edited.updatedAt })).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
    });
  });
});

// 가짜 query builder (archive.test.ts 와 같은 방식 + insert·update·single)
function fakeDb(result: unknown) {
  const calls: [string, ...unknown[]][] = [];
  const builder: Record<string, unknown> = {};
  for (const name of ['from', 'select', 'insert', 'update', 'eq', 'single']) {
    builder[name] = (...args: unknown[]) => {
      calls.push([name, ...args]);
      return builder;
    };
  }
  builder.then = (resolve: (v: unknown) => unknown) => resolve({ data: result, error: null });
  return { db: () => builder as unknown as Db, calls };
}

describe('real 저장·수정 — 쿼리 모양 (DB 안 부름)', () => {
  const row = { ...jest.requireActual<typeof import('./__fixtures__/db')>('./__fixtures__/db').myExperienceRow };

  it('저장: insert(쓸 수 있는 칸만) → select * → single. user_id 안 보냄', async () => {
    const { db, calls } = fakeDb(row);
    await createRealArchiveRepo(db).createMine({ userId: me, input });
    expect(calls.map((c) => c[0])).toEqual(['from', 'insert', 'select', 'single']);
    expect(calls[1][1]).toEqual(toExperienceWrite(input));
    expect(calls[1][1]).not.toHaveProperty('user_id');
  });

  it('수정: id·user_id·updated_at(글자 그대로) 셋 다 걸고, 0행이면 VERSION_CONFLICT', async () => {
    const stamp = '2026-12-27T06:00:00.123456+00:00';
    const hit = fakeDb([row]);
    await createRealArchiveRepo(hit.db).updateMine({ userId: me, id: 'exp-1', input, lastUpdatedAt: stamp });
    expect(hit.calls).toEqual([
      ['from', 'experience'],
      ['update', toExperienceWrite(input)],
      ['eq', 'id', 'exp-1'],
      ['eq', 'user_id', me],
      ['eq', 'updated_at', stamp],
      ['select', '*'],
    ]);
    const miss = fakeDb([]);
    await expect(createRealArchiveRepo(miss.db).updateMine({ userId: me, id: 'exp-1', input, lastUpdatedAt: stamp })).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
    });
  });
});

describe('저장 훅 — 다시 시도 0번', () => {
  it('NETWORK 로 실패해도 자동으로 다시 보내지 않음 (두 번 저장 방지)', async () => {
    setMockArchiveScenario('network');
    const spy = jest.spyOn(repos.archive, 'createMine');
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>
        <SessionProvider>{children}</SessionProvider>
      </QueryClientProvider>
    );
    const { result } = await renderHook(() => useCreateExperience(), { wrapper: Wrapper });
    await act(async () => {
      await result.current.mutateAsync(input).catch(() => {});
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ code: 'NETWORK' });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(result.current.failureCount).toBe(1);
    spy.mockRestore();
    client.clear();
  });
});
