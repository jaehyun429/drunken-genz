// 서버 연결 확인 (P2-T1 서버 절반, 12/27). Claude 를 안 부르는 GET 두 개만 — 헬스체크(로그인 없이)와 공식 활동 검색(JWT)
// 개발용 SessionPanel 버튼에서만 쓴다. 기록 저장·regenerate 처럼 비용이 드는 요청은 여기 넣지 않는다
import { isAppError } from './AppError';
import { api, unwrap } from './client';

export type ServerCheckLine = { name: string; ok: boolean; detail: string };

async function line(name: string, run: () => Promise<string>): Promise<ServerCheckLine> {
  try {
    return { name, ok: true, detail: await run() };
  } catch (e) {
    return { name, ok: false, detail: isAppError(e) ? `${e.code} — ${e.message}` : String(e) };
  }
}

export async function checkServer(): Promise<ServerCheckLine[]> {
  return [
    await line('GET /v1/health', async () => JSON.stringify(await unwrap(api.GET('/v1/health')))),
    await line('GET /v1/activities/search?q=멋쟁이', async () => {
      const data = await unwrap(api.GET('/v1/activities/search', { params: { query: { q: '멋쟁이' } } }));
      return `${(data as { items?: unknown[] }).items?.length ?? '?'}개`;
    }),
  ];
}
