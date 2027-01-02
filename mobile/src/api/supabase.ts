// Supabase 클라이언트 하나 (ROADMAP P2-T2). 앱이 직접 읽고 쓰는 건 "내 데이터만" (CLAUDE.md 3장) — 남의 것·규칙 붙은 것은 서버(client.ts)
// - 키는 anon(publishable)만. service_role 금지
// - EXPO_PUBLIC_DEV_SESSION=real 일 때만 만든다. 가짜 세션(0·1·no-profile)은 mock 이라 Supabase 를 부르지 않는다
// - URL 폴리필 안 넣음: Expo 가 WHATWG URL 을 전역으로 깔아 둠 (expo/src/winter, Expo 문서 "Using Supabase" 12/26 확인)
// - 세션 저장은 AsyncStorage (이미 있는 패키지, 네이티브 다시 빌드 필요 없음)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { SESSION_MODE, type SessionMode } from '@/auth/sessionMode';
import type { Database } from '@/types/supabase';

import { DB_TIMEOUT_MS } from '@/constants/limits';

import { AppError, fromDbError, type DbErrorLike } from './AppError';
import { createTimedFetch } from './timedFetch';

export type Db = SupabaseClient<Database>;
export type DbConfig = { url: string; anonKey: string };

// 클라이언트를 만들 수 없으면 이유 (화면에는 AppError NETWORK 로)
export function dbConfigProblem(mode: SessionMode, config: DbConfig): string | null {
  if (mode.kind !== 'real') return '가짜 세션(EXPO_PUBLIC_DEV_SESSION ≠ real)에서는 Supabase 를 부르지 않음';
  if (!config.url || !config.anonKey) return 'EXPO_PUBLIC_SUPABASE_URL·EXPO_PUBLIC_SUPABASE_ANON_KEY 가 비어 있음 (.env.local)';
  return null;
}

export function createDbClient(config: DbConfig): Db {
  return createClient<Database>(config.url, config.anonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false, // 주소에서 자동으로 로그인하지 않음. 비밀번호 재설정 링크만 그 화면이 직접 처리 (session.tsx openPasswordResetLink)
      // pkce: 메일 링크에 토큰 대신 한 번 쓰는 code 가 온다 — 다른 앱이 같은 스킴으로 링크를 가로채도 이 폰에 저장된 짝이 없으면 못 씀 (01/02)
      flowType: 'pkce',
      // lock 옵션은 안 넣음: supabase-js 2.121 부터 폐기 예정, 기본(lockless)이 권장 (auth-js GoTrueClient 주석, 12/28 확인)
    },
    // 읽기를 라이브러리가 또 3번 다시 시도하지 않게 — 다시 시도는 queryClient 한 곳에서만 (겹치면 오프라인 에러가 50초 넘게 안 뜸, 12/31)
    db: { retry: false },
    // DB 읽기·쓰기 + 로그인 토큰 갱신 요청에도 시간 제한 (12/28 — 오래 켜 둔 뒤 갱신 요청이 끝없이 멈추던 것으로 추정)
    global: { fetch: createTimedFetch(() => globalThis.fetch, () => DB_TIMEOUT_MS) as typeof fetch },
  });
}

let client: Db | null = null;

// 앱 전체가 쓰는 하나. 처음 부를 때 만든다 (값이 비었어도 앱이 켜지다 멈추지 않게, 부르는 순간 에러)
export function getDb(): Db {
  if (client) return client;
  const config = { url: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '', anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '' };
  const problem = dbConfigProblem(SESSION_MODE, config);
  if (problem) throw new AppError('NETWORK', problem);
  client = createDbClient(config);
  // 앱이 앞에 있을 때만 토큰 갱신 (Supabase·Expo 문서 권장. 뒤에서 계속 돌지 않게). 한 번만 등록
  if (Platform.OS !== 'web') {
    const db = client;
    AppState.addEventListener('change', (state) => {
      if (state === 'active') void db.auth.startAutoRefresh();
      else void db.auth.stopAutoRefresh();
    });
  }
  return client;
}

// PostgREST 결과 { data, error } → 데이터, 에러면 AppError (fromDbError: P0001·42501·23514·23505)
// (.single() 의 결과 타입은 {data: Row} | {data: null} 합집합이라 T 가 Row | null 로 잡힐 수 있어 NonNullable 로 돌려준다)
export function unwrapDb<T>(result: { data: T | null; error: DbErrorLike | null }): NonNullable<T> {
  if (result.error) throw fromDbError(result.error);
  if (result.data === null || result.data === undefined) throw new AppError('NOT_FOUND', '행 없음');
  return result.data as NonNullable<T>;
}

// .maybeSingle() 처럼 행이 없을 수 있는 조회 (예: 내 profile 행 — 없으면 온보딩)
export function unwrapDbMaybe<T>(result: { data: T | null; error: DbErrorLike | null }): T | null {
  if (result.error) throw fromDbError(result.error);
  return result.data;
}
