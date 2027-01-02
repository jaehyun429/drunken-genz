// 세션 값의 모양과 context. 진짜(session.tsx)와 가짜(fakeSession.tsx, 개발 전용)가 같이 쓴다
// 화면은 '@/auth/session' 에서 가져온다 (여기서 직접 가져오지 않기)
import { createContext, useContext } from 'react';

import type { SignUpResult } from './emailAuth';

// loading: 저장된 세션을 확인하는 중 (real 만) — 이때 루트 레이아웃은 가드를 정하지 않는다 (ROUTING 6장)
// profileUnknown: 로그인은 됐는데 profile 행을 못 읽음(오프라인 등) — 온보딩으로 보내면 안 됨 ('없음'과 '못 읽음'은 다름, P6 12/29)
export type SessionStatus = 'loading' | 'signedOut' | 'signedIn' | 'profileUnknown';

export function sessionStatus(s: { loading: boolean; session: boolean; profileCheckFailed?: boolean }): SessionStatus {
  if (s.loading) return 'loading';
  if (!s.session) return 'signedOut';
  return s.profileCheckFailed ? 'profileUnknown' : 'signedIn';
}

export type SessionState = {
  mode: 'real' | 'fake';
  status: SessionStatus;
  // 로그인했는지
  session: boolean;
  // 내 profile 행이 있는지 (없으면 온보딩)
  profile: boolean;
  // 내 사용자 id. 로그아웃이면 null
  userId: string | null;
  // 로그인한 이메일 — 계정 화면(SET-01)에만 보여준다. 로그·에러·서버 요청에 넣지 않기
  email: string | null;
  // real: 저장된 세션·profile 을 확인하는 중 (가드가 아직 정해지지 않음)
  loading: boolean;
  // real: 자동 로그인·profile 조회가 실패한 이유 (글자 그대로 stub 에). 값(이메일·비밀번호)은 넣지 않는다
  error: string | null;
  signOut: () => Promise<void>;
  // real + __DEV__: 테스트 계정으로 다시 로그인 (로그아웃 뒤 확인용). 가짜 세션에서는 로그인 상태로 되돌림
  devSignIn: () => Promise<void>;
  // real + __DEV__: 계정 1 ↔ 계정 2 (.env.local _2 가 있을 때만). 로그아웃 → 다른 계정 로그인 → 가드대로 이동. 지금 계정 번호는 devAccount
  devSwitchAccount: () => Promise<void>;
  // profileUnknown 일 때 profile 다시 확인 (화면의 '다시 시도')
  retryProfileCheck: () => void;
  devAccount: 1 | 2 | null;
  hasSecondDevAccount: boolean;
  // 온보딩 프로필 만들기 (PRF-⑨, P2-T3b). 닉네임은 검사·앞뒤 공백 정리가 끝난 값. 실패하면 AppError 를 던진다
  // real: profile 행 insert (명세 1.7, 앱 직접) → 성공하면 profile=true 라 가드가 (app) 으로 보낸다 / 가짜: 메모리에서만
  createProfile: (nickname: string) => Promise<void>;
  // 이메일 로그인·가입 (P2-A, 팀 베타). 실패하면 AppError (AUTH_* · NETWORK) 를 던진다. 성공하면 세션이 바뀌어 가드가 이동
  signInWithEmail: (email: string, password: string) => Promise<void>;
  // 'checkEmail' = Supabase "Confirm email" 이 켜져 있어 메일의 링크를 눌러야 로그인됨
  signUpWithEmail: (email: string, password: string) => Promise<SignUpResult>;
  // 비밀번호 찾기 (01/02): 메일 보내기 → 링크의 code 로 로그인 → 새 비밀번호. 가입 안 된 이메일이어도 성공으로 온다 (Supabase 가 숨김)
  requestPasswordReset: (email: string) => Promise<void>;
  openPasswordResetLink: (code: string) => Promise<void>;
  changePassword: (password: string) => Promise<void>;
};

// 가짜 세션의 내 id. 뼈대에서 /user/{내 id} → /profile 확인용 (screens.ts 의 MOCK_ID.me)
export const DEV_USER_ID = 'user-me';

export type Snapshot = Pick<SessionState, 'session' | 'profile' | 'userId'>;

export const SessionContext = createContext<SessionState | null>(null);

export function useSession(): SessionState {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession 은 SessionProvider 안에서만 쓴다');
  return value;
}
