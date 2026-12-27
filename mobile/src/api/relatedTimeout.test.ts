// 관련 경험 60초 타임아웃 (12/27): 끊기면 빈 결과가 아니라 NETWORK + details.timeout
import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { RELATED_TIMEOUT_MS } from '@/constants/limits';

import { createApiClient } from './client';
import { createRealCardRepo } from './real/cards';

afterEach(() => {
  jest.useRealTimers();
});

describe('POST /related 타임아웃', () => {
  it('응답이 없으면 60초에 끊고 timeout 에러, 그 전엔 기다림', async () => {
    jest.useFakeTimers();
    let aborted = false;
    const neverFetch = ((req: Request) =>
      new Promise((_, reject) => {
        req.signal.addEventListener('abort', () => {
          aborted = true;
          reject(new DOMException('Aborted', 'AbortError'));
        });
      })) as unknown as typeof fetch;
    const repo = createRealCardRepo(createApiClient('https://api.example.com', undefined, neverFetch));
    const p = repo.related({ questionId: 'q-1' });
    const caught = p.catch((e: unknown) => e);
    await jest.advanceTimersByTimeAsync(RELATED_TIMEOUT_MS - 1000);
    expect(aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1000);
    expect(await caught).toMatchObject({ code: 'NETWORK', details: { timeout: true } });
  });

  it('빈 목록 응답은 에러가 아니라 빈 결과', async () => {
    const okFetch = (async () => new Response(JSON.stringify({ items: [], next_cursor: null }), { status: 200, headers: { 'content-type': 'application/json' } })) as unknown as typeof fetch;
    const repo = createRealCardRepo(createApiClient('https://api.example.com', undefined, okFetch));
    expect(await repo.related({ questionId: 'q-1' })).toEqual({ items: [], nextCursor: null });
  });
});
