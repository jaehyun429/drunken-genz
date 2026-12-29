// 앱 안의 단 하나의 캐시 기본값 (ROADMAP P2 그림 가운데 층)
import { QueryClient } from '@tanstack/react-query';

import { isAppError } from './AppError';

// NETWORK(오프라인·서버 대신 다른 게 답함)만 다시 시도. 4xx·AI 실패는 다시 해도 같으므로 바로 에러
// 시간 초과(details.timeout, 15초·60초)는 다시 시도 안 함 — 다시 하면 또 기다려서 에러까지 45초 넘게 걸렸음 (P6 오프라인 12/29)
const NETWORK_RETRY_MAX = 2;

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (!isAppError(error) || error.code !== 'NETWORK') return false;
  if (error.details?.timeout) return false;
  return failureCount < NETWORK_RETRY_MAX;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        // 30초 안에 다시 열면 캐시로 바로 (화면 이동마다 서버를 두드리지 않게)
        staleTime: 30_000,
      },
      // 쓰기는 다시 시도하지 않는다 (Q&A·공개 확정이 두 번 가면 안 됨. 회차 기록처럼 id 를 앱이 만드는 것만 예외로 그 훅에서)
      mutations: { retry: false },
    },
  });
}
// 401 UNAUTHENTICATED → 로그아웃은 서버 클라이언트(client.ts setAuthHooks)가 한 곳에서 한다. 여기서 또 하지 않는다
