// 시간 제한 (12/27·12/28): 서버 요청 15초(관련 경험 60초), 토큰 확인 10초, Supabase 15초. 끊기면 빈 결과가 아니라 NETWORK + details.timeout
import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { RELATED_TIMEOUT_MS, SERVER_TIMEOUT_MS, TOKEN_TIMEOUT_MS } from '@/constants/limits';

import { createApiClient } from './client';
import { createRealCardRepo } from './real/cards';
import { createTimedFetch } from './timedFetch';

afterEach(() => {
  jest.useRealTimers();
});

// 응답이 영영 안 오는 fetch. 끊기면(signal) aborted 를 켠다
function neverFetch() {
  const state = { aborted: false, calls: 0 };
  const fetchImpl = ((req: Request, init?: RequestInit) => {
    state.calls += 1;
    const signal = init?.signal ?? req.signal;
    return new Promise((_, reject) => {
      signal?.addEventListener('abort', () => {
        state.aborted = true;
        reject(new Error('Aborted'));
      });
    });
  }) as unknown as typeof fetch;
  return { state, fetchImpl };
}

const tokenHooks = (getAccessToken: () => Promise<string | null>) => {
  const onUnauthenticated = jest.fn();
  return { hooks: () => ({ getAccessToken, onUnauthenticated }), onUnauthenticated };
};

describe('서버 요청 시간 제한', () => {
  it('관련 경험: 60초 전엔 기다리고 60초에 진짜 끊고 timeout 에러', async () => {
    jest.useFakeTimers();
    const { state, fetchImpl } = neverFetch();
    const repo = createRealCardRepo(createApiClient('https://api.example.com', undefined, fetchImpl));
    const caught = repo.related({ questionId: 'q-1' }).catch((e: unknown) => e);
    await jest.advanceTimersByTimeAsync(RELATED_TIMEOUT_MS - 1000);
    expect(state.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1000);
    expect(await caught).toMatchObject({ code: 'NETWORK', details: { timeout: true } });
    expect(state.aborted).toBe(true);
  });

  it('그 밖의 요청(카드 상세): 15초에 끊김', async () => {
    jest.useFakeTimers();
    const { state, fetchImpl } = neverFetch();
    const repo = createRealCardRepo(createApiClient('https://api.example.com', undefined, fetchImpl));
    const caught = repo.detail('card-1').catch((e: unknown) => e);
    await jest.advanceTimersByTimeAsync(SERVER_TIMEOUT_MS);
    expect(await caught).toMatchObject({ code: 'NETWORK', details: { timeout: true, ms: SERVER_TIMEOUT_MS } });
    expect(state.aborted).toBe(true);
  });

  it('토큰 확인이 안 끝나면 10초에 NETWORK — 요청은 보내지 않고 로그아웃도 안 시킴', async () => {
    jest.useFakeTimers();
    const { state, fetchImpl } = neverFetch();
    const { hooks, onUnauthenticated } = tokenHooks(() => new Promise(() => {}));
    const client = createApiClient('https://api.example.com', hooks, fetchImpl);
    const caught = client.GET('/v1/health').catch((e: unknown) => e);
    await jest.advanceTimersByTimeAsync(TOKEN_TIMEOUT_MS);
    expect(await caught).toMatchObject({ code: 'NETWORK', details: { timeout: true, stage: '로그인 토큰 확인' } });
    expect(state.calls).toBe(0);
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it('빈 목록 응답은 에러가 아니라 빈 결과', async () => {
    const okFetch = (async () => new Response(JSON.stringify({ items: [], next_cursor: null }), { status: 200, headers: { 'content-type': 'application/json' } })) as unknown as typeof fetch;
    const repo = createRealCardRepo(createApiClient('https://api.example.com', undefined, okFetch));
    expect(await repo.related({ questionId: 'q-1' })).toEqual({ items: [], nextCursor: null });
  });
});

describe('createTimedFetch (Supabase 도 같이 씀)', () => {
  it('부른 쪽이 먼저 끊으면 같이 끊김, 제때 오면 그대로', async () => {
    const { state, fetchImpl } = neverFetch();
    const timed = createTimedFetch(() => fetchImpl, () => 15_000);
    const outer = new AbortController();
    const p = timed('https://db.example.com/rest/v1/experience', { signal: outer.signal }).catch((e: unknown) => e);
    outer.abort();
    await p;
    expect(state.aborted).toBe(true);
    const ok = createTimedFetch(() => (async () => new Response('ok')) as unknown as typeof fetch, () => 15_000);
    expect(await (await ok('https://db.example.com')).text()).toBe('ok');
  });
});
