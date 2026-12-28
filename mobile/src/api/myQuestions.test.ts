// 내 질문 목록 (P2-T6): real 쿼리 모양(내 것만, 최근 batch 1개) + mock 의 서버 규칙 흉내(새 생성 때 안 담은 질문 지움, retry 404·400)
import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';

import * as fx from './__fixtures__/db';
import { toMyQuestion, toQuestionUpdate } from './dbMappers';
import { createMockRepos, setMockDelay } from './mock';
import { createMockQuestionStore } from './mock/questions';
import { createRealMyQuestionsRepo } from './real/myQuestions';
import type { Db } from './supabase';

beforeAll(() => setMockDelay(0));
afterEach(() => {
  jest.useRealTimers();
});

const me = 'user-me';

// 테이블마다 따로 적고, 테이블마다 정해 둔 결과를 돌려주는 가짜 builder
function fakeDb(result: Record<string, unknown>) {
  const calls: Record<string, [string, ...unknown[]][]> = {};
  const db = () => {
    let table = '';
    const builder: Record<string, unknown> = {};
    for (const name of ['select', 'eq', 'order', 'limit', 'maybeSingle']) {
      builder[name] = (...args: unknown[]) => {
        calls[table].push([name, ...args]);
        return builder;
      };
    }
    builder.from = (t: string) => {
      table = t;
      calls[t] = [];
      return builder;
    };
    builder.then = (resolve: (v: unknown) => unknown) => resolve({ data: result[table], error: null });
    return builder as unknown as Db;
  };
  return { db, calls };
}

describe('질문 목록 real — 쿼리 모양 (DB 안 부름)', () => {
  it('경험·최근 batch·질문 셋 다 user_id 를 걸고, batch 는 generation desc 1개', async () => {
    const { db, calls } = fakeDb({
      experience: { created_at: fx.myExperienceRow.created_at },
      question_batch: fx.questionBatchRowBase,
      question: [fx.questionRowBase],
    });
    const r = await createRealMyQuestionsRepo(db).forExperience({ userId: me, experienceId: 'exp-1' });
    expect(calls.experience).toEqual([['select', 'created_at'], ['eq', 'id', 'exp-1'], ['eq', 'user_id', me], ['maybeSingle']]);
    expect(calls.question_batch).toEqual([
      ['select', '*'],
      ['eq', 'experience_id', 'exp-1'],
      ['eq', 'user_id', me],
      ['order', 'generation', { ascending: false }],
      ['limit', 1],
      ['maybeSingle'],
    ]);
    expect(calls.question).toContainEqual(['eq', 'user_id', me]);
    expect(r.batch).toMatchObject({ status: 'done', generation: 1, noNew: false });
    expect(r.questions[0]).toMatchObject({ id: 'q-1', type: 'try_next', saved: false });
    expect(r.experienceCreatedAt).toBe(fx.myExperienceRow.created_at);
  });

  it('batch 가 없으면 null, 경험이 없거나 남의 것이면 NOT_FOUND', async () => {
    const none = fakeDb({ experience: { created_at: fx.myExperienceRow.created_at }, question_batch: null, question: [] });
    expect((await createRealMyQuestionsRepo(none.db).forExperience({ userId: me, experienceId: 'exp-1' })).batch).toBeNull();
    const other = fakeDb({ experience: null, question_batch: null, question: [] });
    await expect(createRealMyQuestionsRepo(other.db).forExperience({ userId: me, experienceId: 'exp-other' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});

describe('질문 목록 mock — 서버 규칙 흉내', () => {
  it('완료: 더 적어보기 2 · 해볼 것 1 · 상상해보기 1', async () => {
    const store = createMockQuestionStore('done');
    const r = await store.repo.forExperience({ userId: me, experienceId: 'exp-1' });
    expect(r.questions.map((q) => q.type).sort()).toEqual(['imagine', 'try_next', 'write_more', 'write_more']);
  });

  it('다시 만들기 → pending → 시간이 지나면 done, 담지 않은 질문은 새 것으로 바뀜. 24시간 1번 넘으면 429', async () => {
    jest.useFakeTimers({ now: Date.parse('2026-12-27T12:00:00Z') });
    const store = createMockQuestionStore('done');
    const repos = createMockRepos(store);
    const before = await store.repo.forExperience({ userId: me, experienceId: 'exp-1' });
    expect((await repos.questions.regenerate('exp-1')).status).toBe('pending');
    expect((await store.repo.forExperience({ userId: me, experienceId: 'exp-1' })).batch?.status).toBe('pending');
    jest.advanceTimersByTime(6000);
    const after = await store.repo.forExperience({ userId: me, experienceId: 'exp-1' });
    expect(after.batch).toMatchObject({ status: 'done', generation: 2 });
    expect(after.questions.map((q) => q.id)).not.toEqual(expect.arrayContaining(before.questions.map((q) => q.id)));
    await expect(repos.questions.regenerate('exp-1')).rejects.toMatchObject({ code: 'QUESTION_REGEN_LIMIT', status: 429 });
  });

  it('retry: batch 없으면 404, connection 실패가 아니면 400, connection 실패면 pending', async () => {
    const none = createMockRepos(createMockQuestionStore('noneSlow'));
    await expect(none.questions.retry('exp-1')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const model = createMockRepos(createMockQuestionStore('failedModel'));
    await expect(model.questions.retry('exp-1')).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    const conn = createMockQuestionStore('failedConnection');
    expect((await createMockRepos(conn).questions.retry('exp-1')).status).toBe('pending');
    expect((await conn.repo.forExperience({ userId: me, experienceId: 'exp-1' })).batch).toMatchObject({ status: 'pending', failureReason: null });
  });

  it('NETWORK 시나리오·남의 경험', async () => {
    await expect(createMockQuestionStore('network').repo.forExperience({ userId: me, experienceId: 'exp-1' })).rejects.toMatchObject({ code: 'NETWORK' });
    await expect(createMockQuestionStore('done').repo.forExperience({ userId: me, experienceId: 'exp-other' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('해봤어요 답 칸 (db/011 done_answer)', () => {
  it('patch → done_answer, 줄바꿈은 한 줄로·빈 값은 null, 읽을 때 doneAnswer', async () => {
    expect(toQuestionUpdate({ doneAnswer: ' 일정부터\n 모았을 것 ' })).toEqual({ done_answer: '일정부터 모았을 것' });
    expect(toQuestionUpdate({ doneAnswer: '  ' })).toEqual({ done_answer: null });
    expect(toQuestionUpdate({ saved: true })).not.toHaveProperty('done_answer');
    expect(toMyQuestion({ ...fx.questionRowBase, done_answer: '답' }).doneAnswer).toBe('답');
  });
});
