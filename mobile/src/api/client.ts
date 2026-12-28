// FastAPI 클라이언트 (ROADMAP P2-T2). 서버와 대화하는 곳은 src/api 뿐 — 화면은 이걸 직접 import 하지 않는다
// 타입은 루트 app-types/server-api.ts (재현이 gen_app_types.sh 로 갱신). import type 이라 번들에 안 들어간다
import createClient, { type Client, type Middleware } from 'openapi-fetch';

import type { paths } from '@server-api';

import { AppError, fromNetworkError, fromServerResponse } from './AppError';
import { costLabelFor, countCost } from './costMeter';
import { createTimedFetch, withTimeout } from './timedFetch';
import { ANALYSIS_TIMEOUT_MS, RELATED_TIMEOUT_MS, SERVER_TIMEOUT_MS, TOKEN_TIMEOUT_MS } from '@/constants/limits';

export type ApiClient = Client<paths>;

export type AuthHooks = {
  // Supabase 세션의 access_token. 없으면 헤더를 안 붙인다 (P2-T3 에서 supabase.auth.getSession 연결)
  getAccessToken: () => Promise<string | null> | string | null;
  // 401 UNAUTHENTICATED → (갱신해도 안 되면) signOut → 가드가 (auth) 로 (ROUTING 6장). P2-T3 에서 연결
  onUnauthenticated: () => void;
  // 401 을 받으면 먼저 세션을 한 번 갱신해 본다 (supabase.auth.refreshSession). 성공이면 true. 없으면 바로 로그아웃
  refreshSession?: () => Promise<boolean>;
};

const noAuth: AuthHooks = { getAccessToken: () => null, onUnauthenticated: () => {} };

// 무료 ngrok 은 처음 요청에 안내 HTML 을 줄 수 있다 (이슈 #22) → 모든 서버 요청에 건너뛰기 헤더 (12/27 하영).
// ngrok 이 아닌 서버엔 의미 없는 헤더일 뿐 (서버 CORS 는 allow_headers=["*"])
export const NGROK_SKIP_HEADER = 'ngrok-skip-browser-warning';

function isJsonResponse(response: Response): boolean {
  return (response.headers.get('content-type') ?? '').includes('json');
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// 401 처리 (12/28, 오래 켜 둔 뒤 로그아웃되던 문제): 서버 401 → 세션 갱신 1번 → 같은 요청 1번 다시 → 또 401 이면 그때 로그아웃
// 동시에 401 이 여러 개 와도 갱신은 하나로 묶는다 (같은 refresh token 을 두 번 쓰면 Supabase 가 세션을 끊을 수 있어서). 갱신 10초 제한
const devLog = (...args: unknown[]) => {
  if (__DEV__) console.warn('[세션]', ...args);
};
const pathOf = (url: string) => url.replace(/^.*\/v1\//, '/v1/').replace(/\?.*$/, '');

function errorMiddleware(baseUrl: string, getHooks: () => AuthHooks, retryFetch: () => typeof fetch): Middleware {
  // 다시 보낼 때 쓸 요청 사본 (본문은 한 번 보내면 못 읽음)
  const copies = new WeakMap<Request, Request>();
  let refreshing: Promise<boolean> | null = null;
  const refreshOnce = (hooks: AuthHooks): Promise<boolean> => {
    if (!hooks.refreshSession) return Promise.resolve(false);
    refreshing ??= withTimeout(hooks.refreshSession(), TOKEN_TIMEOUT_MS, '로그인 갱신')
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  };

  // 응답 검사: 에러면 AppError 를 던지고, 401 이면 (재시도 뒤에만) 로그아웃
  const check = async (request: Request, response: Response, logoutOn401: boolean): Promise<AppError | null> => {
    if (!response.ok) {
      const error = fromServerResponse(response.status, await readBody(response.clone()));
      if (error.code === 'UNAUTHENTICATED' && logoutOn401) {
        devLog('서버 401 → 로그아웃', request.method, pathOf(request.url), error.message);
        getHooks().onUnauthenticated();
      }
      return error;
    }
    // 2xx 인데 JSON 이 아님 = 서버가 아닌 무언가가 답함 (ngrok 안내 화면 등)
    if (response.status !== 204 && !isJsonResponse(response)) {
      return new AppError('NETWORK', `JSON 이 아닌 응답 (${response.headers.get('content-type') ?? '없음'})`, { status: response.status });
    }
    return null;
  };

  return {
    async onRequest({ request }) {
      if (!baseUrl) throw new AppError('NETWORK', 'EXPO_PUBLIC_API_URL 이 비어 있음 (.env.local)');
      // 토큰 가져오기(만료면 갱신 요청)가 멈추면 요청 전체가 끝없이 기다림 → 10초 제한. 401 이 아니라 NETWORK (로그아웃시키지 않음)
      const token = await withTimeout(getHooks().getAccessToken(), TOKEN_TIMEOUT_MS, '로그인 토큰 확인');
      if (token) request.headers.set('Authorization', `Bearer ${token}`);
      request.headers.set(NGROK_SKIP_HEADER, 'true');
      const cost = costLabelFor(request.method, request.url);
      if (cost) countCost(cost); // 💰 개발 패널 카운터 (__DEV__ 만)
      copies.set(request, request.clone());
      return request;
    },
    async onResponse({ request, response }) {
      if (response.status === 401) {
        const hooks = getHooks();
        const copy = copies.get(request);
        if (copy && (await refreshOnce(hooks))) {
          const token = await withTimeout(hooks.getAccessToken(), TOKEN_TIMEOUT_MS, '로그인 토큰 확인');
          if (token) copy.headers.set('Authorization', `Bearer ${token}`);
          const retried = await retryFetch()(copy);
          const error = await check(copy, retried, true);
          if (error) throw error;
          devLog('서버 401 → 갱신 성공으로 로그아웃 막음', request.method, pathOf(request.url));
          return retried;
        }
        if (hooks.refreshSession) devLog('서버 401 → 갱신 실패', request.method, pathOf(request.url));
      }
      const error = await check(request, response, true);
      if (error) throw error;
      return undefined;
    },
    onError({ error }) {
      return fromNetworkError(error);
    },
  };
}

// baseUrl 은 /v1 앞까지 (예: https://xxx.ngrok-free.dev/team — 경로가 붙어도 됨). 요청 경로가 /v1/... 로 시작한다
// 끝의 / 는 openapi-fetch 가 떼므로 // 가 안 생긴다 (AppError.test.ts)
// 주소별 시간 제한: 관련 경험만 길게
export function serverTimeoutFor(url: string): number {
  if (/\/v1\/related(\?|$)/.test(url)) return RELATED_TIMEOUT_MS;
  // 분석·새 문장은 서버가 그 자리에서 Claude 계산 (응답만 바꾸는 feedback 은 보통 시간)
  if (/\/v1\/analysis(\/criteria\/retry)?(\?|$)/.test(url)) return ANALYSIS_TIMEOUT_MS;
  return SERVER_TIMEOUT_MS;
}

export function createApiClient(
  baseUrl: string,
  getHooks: () => AuthHooks = () => noAuth,
  fetchImpl?: typeof fetch,
): ApiClient {
  // 주소가 비면 Request 를 만들다 TypeError 가 나서 미들웨어까지 못 온다 → 자리 주소를 넣고 onRequest 에서 막는다
  // 모든 서버 요청에 시간 제한 (관련 경험 60초, 나머지 15초) — 진짜로 끊고 NETWORK(details.timeout). 401 재시도도 같은 fetch
  const timedFetch = createTimedFetch(() => fetchImpl ?? globalThis.fetch, serverTimeoutFor) as typeof fetch;
  const client = createClient<paths>({ baseUrl: baseUrl || 'http://api-url-missing.invalid', fetch: timedFetch });
  client.use(errorMiddleware(baseUrl, getHooks, () => timedFetch));
  return client;
}

// 앱 전체가 쓰는 하나. 로그인 연결은 setAuthHooks 로 (P2-T3)
let authHooks: AuthHooks = noAuth;
export function setAuthHooks(hooks: AuthHooks) {
  authHooks = hooks;
}

export const api = createApiClient(process.env.EXPO_PUBLIC_API_URL ?? '', () => authHooks);

// 에러는 미들웨어가 AppError 로 던지므로 여기 오면 성공. 응답 타입만 꺼낸다
export async function unwrap<T>(call: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, error, response } = await call;
  if (error !== undefined) throw fromServerResponse(response.status, error);
  return data as T;
}
