// 서버·DB·네트워크 에러를 하나의 AppError { code } 로 (ROUTING 6장). 화면은 code 만 본다
import { DB_CONSTRAINTS, ERROR_MESSAGES, isServerErrorCode, type ErrorCode } from '@/constants/errors';

export class AppError extends Error {
  readonly code: ErrorCode;
  // HTTP 상태. DB·네트워크 에러면 없음
  readonly status?: number;
  // 서버 details 그대로 (예: VALIDATION_FAILED 의 field, QUESTION_REGEN_LIMIT 의 limit·window_hours)
  readonly details: Record<string, unknown>;

  constructor(code: ErrorCode, message = '', options: { status?: number; details?: Record<string, unknown> } = {}) {
    super(message ? `${code}: ${message}` : code);
    this.name = 'AppError';
    this.code = code;
    this.status = options.status;
    this.details = options.details ?? {};
  }
}

// 화면에 보일 글자. 코드·원문은 개발 빌드에서만 덧붙인다 — 사용자에게 (NETWORK)·TypeError 같은 글자가 보이지 않게 (01/02)
export function errorText(e: unknown): string {
  if (isAppError(e)) return withDevCode(ERROR_MESSAGES[e.code], e.code);
  return __DEV__ ? String(e) : ERROR_MESSAGES.UNKNOWN;
}

export function withDevCode(text: string, code: string): string {
  return __DEV__ ? `${text} (${code})` : text;
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// loc·field 앞의 위치 표시(body·query·path)는 화면이 쓸 칸 이름이 아니라서 뗀다. 'body.question_id' → 'question_id'
function stripLocation(parts: unknown[]): string {
  return parts.map(String).filter((part) => part !== 'body' && part !== 'query' && part !== 'path').join('.');
}

// 서버 입력 검사 400 (#39): details.fields = [{ field: 'body.text', type }] 만 있고 details.field 가 없다
// → 첫 번째 것으로 details.field 를 만든다. 화면은 VALIDATION_FAILED 를 늘 details.field 로 본다. fields 는 그대로 둔다
function withField(code: string, details: Record<string, unknown>): Record<string, unknown> {
  if (code !== 'VALIDATION_FAILED' || typeof details.field === 'string' || !Array.isArray(details.fields)) return details;
  const first: unknown = details.fields[0];
  const raw = isRecord(first) && typeof first.field === 'string' ? first.field : '';
  const field = stripLocation(raw.split('.'));
  return field ? { ...details, field } : details;
}

// 서버 응답 (2xx 아님). body 는 JSON 으로 읽은 값, 못 읽었으면 문자열
export function fromServerResponse(status: number, body: unknown): AppError {
  // 1) 명세 형식 { error: { code, message, details } }
  if (isRecord(body) && isRecord(body.error) && typeof body.error.code === 'string') {
    const { code, message, details } = body.error;
    const safeDetails = isRecord(details) ? details : {};
    const text = typeof message === 'string' ? message : '';
    // 모르는 코드는 기본 처리 (응답 호환 규칙). 원래 코드는 details 에 남긴다
    if (!isServerErrorCode(code)) return new AppError('UNKNOWN', text, { status, details: { ...safeDetails, serverCode: code } });
    return new AppError(code, text, { status, details: withField(code, safeDetails) });
  }
  // 2) FastAPI 기본 입력 검사 422 { detail: [{ loc, msg }] } — 옛 서버용. 12/22 #39 부터 서버가 400 형식으로 준다 (withField)
  if (status === 422 && isRecord(body) && Array.isArray(body.detail)) {
    const first = body.detail.find(isRecord);
    const loc = first && Array.isArray(first.loc) ? first.loc : [];
    // loc 예: ['body', 'question_id'] → field 'question_id'
    const field = stripLocation(loc);
    return new AppError('VALIDATION_FAILED', typeof first?.msg === 'string' ? first.msg : '', {
      status,
      details: field ? { field } : {},
    });
  }
  // 3) 형식이 없는 응답 (프록시·ngrok·서버 꺼짐 등). 상태 코드로만 판단
  if (status === 401) return new AppError('UNAUTHENTICATED', '', { status });
  if (status === 403) return new AppError('FORBIDDEN', '', { status });
  if (status === 404) return new AppError('NOT_FOUND', '', { status });
  if (status === 502 || status === 503 || status === 504) return new AppError('NETWORK', `HTTP ${status}`, { status });
  return new AppError('UNKNOWN', `HTTP ${status}`, { status });
}

// fetch 자체가 실패 (오프라인·DNS·연결 끊김) 또는 JSON 이 아닌 2xx (ngrok 안내 화면 등)
export function fromNetworkError(error: unknown): AppError {
  if (isAppError(error)) return error;
  return new AppError('NETWORK', error instanceof Error ? error.message : String(error));
}

// Supabase(PostgREST) 에러 모양. supabase-js 의 PostgrestError 와 같은 필드
export type DbErrorLike = { code?: string | null; message?: string | null; details?: string | null; hint?: string | null };

// DB 직접 호출 거부 → 앱 에러 코드 (ROUTING 6장, docs/앱_기록_저장_안내.md "에러 코드")
export function fromDbError(error: DbErrorLike): AppError {
  const code = error.code ?? '';
  const message = error.message ?? '';
  // check·unique 위반이면 어느 제약인지 (예: profile_nickname_no_contact). 같은 VALIDATION_FAILED 라도 화면이 문구를 고를 수 있게
  // unique 인덱스도 메시지에는 'unique constraint "<인덱스 이름>"' 으로 나온다
  const constraint = /constraint "([^"]+)"/.exec(message)?.[1];
  const known = constraint ? DB_CONSTRAINTS[constraint] : undefined;
  const details: Record<string, unknown> = {
    dbCode: code,
    ...(constraint ? { constraint } : {}),
    ...(known ? { field: known.field, reason: known.reason } : {}),
  };
  // 연결 실패 (오프라인·시간 초과): supabase-js 는 fetch 에러를 code 없이 message 로만 준다 → NETWORK (자동 다시 시도·'인터넷 연결' 문구, P6 12/29)
  if (!code && /network request failed|failed to fetch|fetch failed|networkerror|load failed|aborted|abort|timed? ?out|초 안에/i.test(message)) {
    // 시간 초과(우리 timedFetch 15초·abort)는 표시 — 다시 시도하면 또 15초라 queryClient 가 다시 시도하지 않음
    const timeout = /aborted|abort|timed? ?out|초 안에/i.test(message);
    return new AppError('NETWORK', message, { details: timeout ? { ...details, timeout: true } : details });
  }
  // 트리거가 raise exception '<코드>' (P0001): QUESTION_SAVE_LIMIT, FORBIDDEN (db/002_jaehyun_rls.sql)
  if (code === 'P0001') {
    return isServerErrorCode(message) ? new AppError(message, '', { details }) : new AppError('UNKNOWN', message, { details });
  }
  // 권한 없음: 못 쓰는 칸, 남의 것, 끝난 활동에 회차 기록
  if (code === '42501') return new AppError('FORBIDDEN', message, { details });
  // check 제약 위반: 글자 수·칩 개수·목록 밖 값, profile.nickname
  if (code === '23514') return new AppError('VALIDATION_FAILED', message, { details });
  // 남이 쓰는 닉네임 (POL-35): 같은 23505 라도 "이미 저장됨"이 아니라 실패
  if (code === '23505' && constraint === 'profile_nickname_unique') return new AppError('NICKNAME_TAKEN', message, { details: { ...details, field: 'nickname' } });
  // 같은 id 이미 있음: 회차 기록 재전송·내 profile 행 이미 있음 → 호출한 쪽이 성공으로 처리
  if (code === '23505') return new AppError('DUPLICATE', message, { details });
  return new AppError('UNKNOWN', message, { details });
}

// 기록 수정: updated_at 이 달라 0행 갱신 → VERSION_CONFLICT (ROUTING 6장). 쓰는 곳은 P2-T5 기록 저장소
export function versionConflict(): AppError {
  return new AppError('VERSION_CONFLICT', '0행 갱신 (updated_at 다름)');
}
