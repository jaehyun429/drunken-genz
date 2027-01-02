// 서버 401 → 세션 갱신 1번 → 같은 요청 다시 → 또 401 이면 로그아웃 (12/28, 오래 켜 둔 뒤 로그아웃 문제)
import { describe, expect, it, jest } from '@jest/globals';

import { createApiClient, type AuthHooks } from './client';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const unauth = () => json(401, { error: { code: 'UNAUTHENTICATED', message: 'expired', details: {} } });

function setup(responses: (req: Request, n: number) => Response | Promise<Response>, refresh: () => Promise<boolean>) {
  const seen: Request[] = [];
  let token = 'old';
  const hooks: AuthHooks = {
    getAccessToken: () => token,
    onUnauthenticated: jest.fn(),
    refreshSession: jest.fn(async () => {
      const ok = await refresh();
      if (ok) token = 'new';
      return ok;
    }),
  };
  const fetchImpl = (async (req: Request) => {
    seen.push(req);
    return responses(req, seen.length);
  }) as unknown as typeof fetch;
  return { client: createApiClient('https://api.example.com', () => hooks, fetchImpl), hooks, seen };
}

describe('401 → 갱신 → 다시', () => {
  it('갱신 성공 → 새 토큰으로 같은 요청(본문 포함) 한 번 더 → 200, 로그아웃 안 함', async () => {
    const { client, hooks, seen } = setup(
      (req) => (req.headers.get('Authorization') === 'Bearer new' ? json(200, { ok: true }) : unauth()),
      async () => true,
    );
    const { data } = await client.POST('/v1/analysis', { body: { force: false } });
    expect(data).toEqual({ ok: true });
    expect(hooks.refreshSession).toHaveBeenCalledTimes(1);
    expect(hooks.onUnauthenticated).not.toHaveBeenCalled();
    expect(seen).toHaveLength(2);
    expect(await seen[1].text()).toBe(JSON.stringify({ force: false }));
  });

  it('갱신 실패 → 로그아웃 + UNAUTHENTICATED', async () => {
    const { client, hooks, seen } = setup(() => unauth(), async () => false);
    await expect(client.GET('/v1/health')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(hooks.onUnauthenticated).toHaveBeenCalledTimes(1);
    expect(seen).toHaveLength(1);
  });

  it('갱신했는데 또 401 → 그때 로그아웃', async () => {
    const { client, hooks } = setup(() => unauth(), async () => true);
    await expect(client.GET('/v1/health')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(hooks.refreshSession).toHaveBeenCalledTimes(1);
    expect(hooks.onUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('동시에 401 세 개 → 갱신은 1번, 셋 다 성공', async () => {
    let release!: (v: boolean) => void;
    const gate = new Promise<boolean>((r) => (release = r));
    const { client, hooks } = setup((req) => (req.headers.get('Authorization') === 'Bearer new' ? json(200, { ok: true }) : unauth()), () => gate);
    const calls = [client.GET('/v1/health'), client.GET('/v1/health'), client.GET('/v1/health')];
    await new Promise((r) => setTimeout(r, 0));
    release(true);
    const out = await Promise.all(calls);
    expect(out.map((o) => o.data)).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(hooks.refreshSession).toHaveBeenCalledTimes(1);
    expect(hooks.onUnauthenticated).not.toHaveBeenCalled();
  });

  it('갱신이 10초 넘게 멈추면 실패로 보고 로그아웃', async () => {
    jest.useFakeTimers();
    try {
      const { client, hooks } = setup(() => unauth(), () => new Promise<boolean>(() => undefined));
      const call = client.GET('/v1/health');
      const settled = expect(call).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
      await jest.advanceTimersByTimeAsync(10_001);
      await settled;
      expect(hooks.onUnauthenticated).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });
});
