// 시간 제한 fetch (12/28 — 앱을 오래 켜 둔 뒤 서버 요청이 "불러오는 중…"에서 끝없이 멈추던 문제)
// 정해진 시간이 지나면 AbortController 로 요청을 진짜 끊고 AppError NETWORK (details.timeout) 로 끝낸다 → 화면은 에러 + 다시 시도
// 서버(client.ts)와 Supabase(supabase.ts, DB 읽기·쓰기 + 로그인 토큰 갱신)가 같이 쓴다
import { AppError } from './AppError';

type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return (input as Request).url;
}

// timeoutFor: 주소마다 몇 ms 기다릴지 (관련 경험만 길게)
export function createTimedFetch(base: () => FetchLike, timeoutFor: (url: string) => number): FetchLike {
  return (input, init) => {
    const ms = timeoutFor(urlOf(input));
    const controller = new AbortController();
    // 부른 쪽이 따로 끊으면(화면을 떠나 TanStack 이 취소 등) 같이 끊는다
    const outer = init?.signal ?? (typeof input === 'object' && 'signal' in input ? (input as Request).signal : undefined);
    if (outer?.aborted) controller.abort();
    outer?.addEventListener?.('abort', () => controller.abort());
    return new Promise<Response>((resolve, reject) => {
      const timer = setTimeout(() => {
        controller.abort();
        reject(new AppError('NETWORK', `응답이 ${ms / 1000}초 안에 오지 않음`, { details: { timeout: true, ms } }));
      }, ms);
      base()(input, { ...init, signal: controller.signal })
        .then(resolve, reject)
        .finally(() => clearTimeout(timer));
    });
  };
}

// 약속(promise) 하나에 시간 제한 — 토큰 가져오기처럼 fetch 가 아닌 기다림에
export function withTimeout<T>(promise: Promise<T> | T, ms: number, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new AppError('NETWORK', `${what}이 ${ms / 1000}초 안에 끝나지 않음`, { details: { timeout: true, ms, stage: what } })), ms);
    Promise.resolve(promise)
      .then(resolve, reject)
      .finally(() => clearTimeout(timer));
  });
}
