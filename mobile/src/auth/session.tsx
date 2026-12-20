// 세션 Provider (ROUTING 0.5, 6장). 가드는 이 값만 본다.
// 뼈대 1차: EXPO_PUBLIC_DEV_SESSION 으로 가짜 세션을 고른다. 진짜 로그인(Supabase Auth)은 P2-T3 에서 이 파일만 바꾼다
import { createContext, useContext, type ReactNode } from 'react';

export type SessionState = {
  // 로그인했는지. P2 에서 Supabase 세션 객체로 바뀐다
  session: boolean;
  // 내 profile 행이 있는지 (없으면 온보딩). P2 에서 profile 조회 결과로 바뀐다
  profile: boolean;
  // 내 사용자 id. 로그아웃이면 null. P2 에서 Supabase 세션의 user.id
  userId: string | null;
};

// 가짜 세션의 내 id. 뼈대에서 /user/{내 id} → /profile 확인용 (screens.ts 의 MOCK_ID.me)
export const DEV_USER_ID = 'user-me';

// 0 = 로그아웃 / 1 = 세션+프로필 (기본) / no-profile = 세션만
export function devSessionFromEnv(value: string | undefined): SessionState {
  switch (value) {
    case '0':
      return { session: false, profile: false, userId: null };
    case 'no-profile':
      return { session: true, profile: false, userId: DEV_USER_ID };
    default:
      return { session: true, profile: true, userId: DEV_USER_ID };
  }
}

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  // EXPO_PUBLIC_* 는 번들에 박히는 값이라 앱이 켜진 동안 바뀌지 않는다
  const value = devSessionFromEnv(process.env.EXPO_PUBLIC_DEV_SESSION);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession 은 SessionProvider 안에서만 쓴다');
  return value;
}
