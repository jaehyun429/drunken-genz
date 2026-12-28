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
  // 401 UNAUTHENTICATED → signOut → 가드가 (auth) 로 (ROUTING 6장). P2-T3 에서 연결
  onUnauthenticated: () => void;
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

function errorMiddleware(baseUrl: string, getHooks: () => AuthHooks): Middleware {
  return {
    async onRequest({ request }) {
      if (!baseUrl) throw new AppError('NETWORK', 'EXPO_PUBLIC_API_URL 이 비어 있음 (.env.local)');
      // 토큰 가져오기(만료면 갱신 요청)가 멈추면 요청 전체가 끝없이 기다림 → 10초 제한. 401 이 아니라 NETWORK (로그아웃시키지 않음)
      const token = await withTimeout(getHooks().getAccessToken(), TOKEN_TIMEOUT_MS, '로그인 토큰 확인');
      if (token) request.headers.set('Authorization', `Bearer ${token}`);
      request.headers.set(NGROK_SKIP_HEADER, 'true');
      const cost = costLabelFor(request.method, request.url);
      if (cost) countCost(cost); // 💰 개발 패널 카운터 (__DEV__ 만)
      return request;
    },
    async onResponse({ request, response }) {
      if (!response.ok) {
        const error = fromServerResponse(response.status, await readBody(response.clone()));
        if (error.code === 'UNAUTHENTICATED') {
          // 12/28 원인 찾기: 오래 켜 둔 뒤 로그아웃되는 문제 (ROADMAP T9 발견). 주소만, 토큰·글은 안 찍음
          if (__DEV__) console.warn('[세션] 서버 401 → 로그아웃', request.method, request.url.replace(/^.*\/v1\//, '/v1/').replace(/\?.*$/, ''), error.message);
          getHooks().onUnauthenticated();
        }
        throw error;
      }
      // 2xx 인데 JSON 이 아님 = 서버가 아닌 무언가가 답함 (ngrok 안내 화면 등)
      if (response.status !== 204 && !isJsonResponse(response)) {
        throw new AppError('NETWORK', `JSON 이 아닌 응답 (${response.headers.get('content-type') ?? '없음'})`, {
          status: response.status,
        });
      }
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
  const client = createClient<paths>({
    baseUrl: baseUrl || 'http://api-url-missing.invalid',
    // 모든 서버 요청에 시간 제한 (관련 경험 60초, 나머지 15초) — 진짜로 끊고 NETWORK(details.timeout)
    fetch: createTimedFetch(() => fetchImpl ?? globalThis.fetch, serverTimeoutFor) as typeof fetch,
  });
  client.use(errorMiddleware(baseUrl, getHooks));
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
