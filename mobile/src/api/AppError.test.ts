// ROUTING 6장 에러 → AppError, P2-T2 서버 클라이언트 미들웨어
import { describe, expect, it, jest } from '@jest/globals';

import { AppError, fromDbError, fromNetworkError, fromServerResponse, versionConflict } from './AppError';
import { createApiClient } from './client';

describe('fromServerResponse — 서버 에러', () => {
  it('명세 형식은 code·details 그대로', () => {
    const e = fromServerResponse(429, {
      error: { code: 'QUESTION_REGEN_LIMIT', message: 'x', details: { limit: 1, window_hours: 24 } },
    });
    expect(e.code).toBe('QUESTION_REGEN_LIMIT');
    expect(e.status).toBe(429);
    expect(e.details).toEqual({ limit: 1, window_hours: 24 });
  });

  it('모르는 코드는 UNKNOWN, 원래 코드는 details.serverCode', () => {
    const e = fromServerResponse(400, { error: { code: 'NEW_THING', message: '' } });
    expect(e.code).toBe('UNKNOWN');
    expect(e.details.serverCode).toBe('NEW_THING');
  });

  it('FastAPI 422 는 VALIDATION_FAILED + field', () => {
    const e = fromServerResponse(422, {
      detail: [{ loc: ['body', 'question_id'], msg: 'Field required', type: 'missing' }],
    });
    expect(e.code).toBe('VALIDATION_FAILED');
    expect(e.details).toEqual({ field: 'question_id' });
  });

  it('서버 400 입력 검사 (#39): details.fields[0] 에서 접두어 뗀 details.field 를 만든다', () => {
    const fields = [{ field: 'body.text', type: 'missing' }];
    const e = fromServerResponse(400, { error: { code: 'VALIDATION_FAILED', message: '입력이 올바르지 않음', details: { fields } } });
    expect(e.code).toBe('VALIDATION_FAILED');
    expect(e.details).toEqual({ field: 'text', fields });
    const query = fromServerResponse(400, { error: { code: 'VALIDATION_FAILED', details: { fields: [{ field: 'query.limit' }] } } });
    expect(query.details.field).toBe('limit');
  });

  it('서버가 details.field 를 직접 주면 그대로, 다른 코드의 fields 는 건드리지 않음', () => {
    const own = fromServerResponse(400, { error: { code: 'VALIDATION_FAILED', details: { field: 'role', fields: [{ field: 'body.x' }] } } });
    expect(own.details.field).toBe('role');
    const other = fromServerResponse(403, { error: { code: 'FORBIDDEN', details: { fields: [{ field: 'body.x' }] } } });
    expect(other.details.field).toBeUndefined();
  });

  it('형식 없는 응답은 상태 코드로', () => {
    expect(fromServerResponse(401, '').code).toBe('UNAUTHENTICATED');
    expect(fromServerResponse(404, '<html>').code).toBe('NOT_FOUND');
    expect(fromServerResponse(502, '<html>bad gateway</html>').code).toBe('NETWORK');
    expect(fromServerResponse(418, 'teapot').code).toBe('UNKNOWN');
  });
});

describe('fromDbError — Supabase 직접 호출', () => {
  it('트리거 메시지 P0001 → 같은 코드', () => {
    expect(fromDbError({ code: 'P0001', message: 'QUESTION_SAVE_LIMIT' }).code).toBe('QUESTION_SAVE_LIMIT');
    expect(fromDbError({ code: 'P0001', message: 'FORBIDDEN' }).code).toBe('FORBIDDEN');
    expect(fromDbError({ code: 'P0001', message: 'something else' }).code).toBe('UNKNOWN');
  });

  it('권한·제약·중복', () => {
    expect(fromDbError({ code: '42501', message: 'new row violates row-level security policy' }).code).toBe('FORBIDDEN');
    expect(fromDbError({ code: '23514', message: 'check constraint' }).code).toBe('VALIDATION_FAILED');
    const nick = fromDbError({ code: '23514', message: 'new row for relation "profile" violates check constraint "profile_nickname_no_contact"' });
    expect(nick.details).toEqual({ dbCode: '23514', constraint: 'profile_nickname_no_contact', field: 'nickname', reason: 'nickname_contact' });
    // 모르는 제약은 이름만, 회차 기록 재전송 같은 23505 는 그대로 DUPLICATE
    expect(fromDbError({ code: '23514', message: 'violates check constraint "experience_role_check"' }).details).toEqual({ dbCode: '23514', constraint: 'experience_role_check' });
    expect(fromDbError({ code: '23505', message: 'duplicate key value violates unique constraint "experience_log_pkey"' }).code).toBe('DUPLICATE');
    expect(fromDbError({ code: '23505', message: 'duplicate key' }).code).toBe('DUPLICATE');
    expect(fromDbError({ code: 'PGRST301', message: '' }).details).toEqual({ dbCode: 'PGRST301' });
  });

  it('0행 갱신은 VERSION_CONFLICT', () => {
    expect(versionConflict().code).toBe('VERSION_CONFLICT');
  });
});

describe('fromNetworkError', () => {
  it('fetch 실패는 NETWORK, AppError 는 그대로', () => {
    expect(fromNetworkError(new TypeError('Network request failed')).code).toBe('NETWORK');
    const original = new AppError('NOT_FOUND');
    expect(fromNetworkError(original)).toBe(original);
  });
});

describe('createApiClient — 미들웨어', () => {
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  function setup(response: () => Response | Promise<Response>, baseUrl = 'https://api.example.com') {
    const seen: Request[] = [];
    const onUnauthenticated = jest.fn();
    const fetchImpl = (async (input: Request) => {
      seen.push(input);
      return response();
    }) as unknown as typeof fetch;
    const client = createApiClient(baseUrl, () => ({ getAccessToken: () => 'tok', onUnauthenticated }), fetchImpl);
    return { client, seen, onUnauthenticated };
  }

  it('성공이면 data, JWT 헤더 + ngrok 건너뛰기 헤더 (ngrok 이 아니어도 늘)', async () => {
    const { client, seen } = setup(() => json(200, { status: 'ok' }));
    const { data } = await client.GET('/v1/health');
    expect(data).toEqual({ status: 'ok' });
    expect(seen[0].headers.get('Authorization')).toBe('Bearer tok');
    expect(seen[0].headers.get('ngrok-skip-browser-warning')).toBe('true');
  });

  it.each([
    ['https://abc.ngrok-free.dev/team', 'https://abc.ngrok-free.dev/team/v1/activities/search?q=%EB%A9%8B'],
    ['https://abc.ngrok-free.dev/team/', 'https://abc.ngrok-free.dev/team/v1/activities/search?q=%EB%A9%8B'],
    ['https://api.example.com', 'https://api.example.com/v1/activities/search?q=%EB%A9%8B'],
  ])('주소 뒤 경로(%s)가 있어도 // 없이 이어 붙음', async (baseUrl, expected) => {
    const { client, seen } = setup(() => json(200, { items: [] }), baseUrl);
    await client.GET('/v1/activities/search', { params: { query: { q: '멋' } } });
    expect(seen[0].url).toBe(expected);
    expect(seen[0].headers.get('ngrok-skip-browser-warning')).toBe('true');
  });

  it('서버 에러는 AppError 로 던짐, 401 이면 onUnauthenticated', async () => {
    const { client, onUnauthenticated } = setup(() =>
      json(401, { error: { code: 'UNAUTHENTICATED', message: 'expired', details: {} } }),
    );
    await expect(client.GET('/v1/health')).rejects.toMatchObject({ code: 'UNAUTHENTICATED', status: 401 });
    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('JSON 이 아닌 2xx (ngrok 안내 화면) 는 NETWORK', async () => {
    const { client } = setup(
      () => new Response('<html>ngrok</html>', { status: 200, headers: { 'content-type': 'text/html' } }),
    );
    await expect(client.GET('/v1/health')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('fetch 실패는 NETWORK', async () => {
    const { client } = setup(() => {
      throw new TypeError('Network request failed');
    });
    await expect(client.GET('/v1/health')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('주소가 비어 있으면 부르는 순간 NETWORK', async () => {
    const { client } = setup(() => json(200, {}), '');
    await expect(client.GET('/v1/health')).rejects.toMatchObject({ code: 'NETWORK' });
  });
});

describe('fromDbError — 연결 실패 (P6 오프라인, 12/29)', () => {
  it('supabase-js 의 fetch 실패·시간 초과는 NETWORK (자동 다시 시도·인터넷 문구)', () => {
    expect(fromDbError({ message: 'TypeError: Network request failed', code: '' }).code).toBe('NETWORK');
    expect(fromDbError({ message: 'TypeError: Failed to fetch' }).code).toBe('NETWORK');
    expect(fromDbError({ message: 'AppError: 응답이 15초 안에 오지 않음', code: '' })).toMatchObject({ code: 'NETWORK', details: { timeout: true } });
    expect(fromDbError({ message: 'something odd', code: '' }).code).toBe('UNKNOWN');
    // code 가 있으면 DB 가 답한 것 — 연결 문제 아님
    expect(fromDbError({ message: 'aborted by trigger', code: '42501' }).code).toBe('FORBIDDEN');
  });
});
