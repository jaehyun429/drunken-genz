// 가짜 세션 (뼈대·mock 확인용). 개발 전용 — session.tsx 가 __DEV__ 안에서만 require 하므로 배포 번들에 안 들어간다 (npm run check:secrets 가 검사)
import { useMemo, useState, type ReactNode } from 'react';

import { AppError } from '@/api/AppError';

import { DEV_USER_ID, SessionContext, sessionStatus, type SessionState, type Snapshot } from './sessionContext';
import type { FakeSession } from './sessionMode';

export function fakeSnapshot(fake: FakeSession): Snapshot {
  switch (fake) {
    case '0':
      return { session: false, profile: false, userId: null };
    case 'no-profile':
      return { session: true, profile: false, userId: DEV_USER_ID };
    default:
      return { session: true, profile: true, userId: DEV_USER_ID };
  }
}

// 가짜: 처음 값은 env, 로그아웃·다시 로그인은 메모리에서만 (앱을 다시 켜면 env 값으로)
export function FakeSessionProvider({ fake, children }: { fake: FakeSession; children: ReactNode }) {
  const [snapshot, setSnapshot] = useState(() => fakeSnapshot(fake));
  const value = useMemo<SessionState>(
    () => ({
      mode: 'fake',
      ...snapshot,
      email: snapshot.session ? 'mock@example.com' : null,
      status: sessionStatus({ loading: false, session: snapshot.session }),
      loading: false,
      error: null,
      signOut: async () => setSnapshot(fakeSnapshot('0')),
      devSignIn: async () => setSnapshot(fakeSnapshot(fake === '0' ? '1' : fake)),
      devSwitchAccount: async () => {},
      retryProfileCheck: () => {},
      devAccount: null,
      hasSecondDevAccount: false,
      createProfile: async () => setSnapshot((s) => (s.session ? { ...s, profile: true } : s)),
      // 가짜: 비밀번호가 wrong 으로 시작하면 틀림, 이메일에 taken 이면 이미 가입, confirm 이면 확인 메일 (화면 상태 확인용)
      signInWithEmail: async (_email, password) => {
        if (password.startsWith('wrong')) throw new AppError('AUTH_INVALID_CREDENTIALS', 'mock');
        setSnapshot(fakeSnapshot('1'));
      },
      signUpWithEmail: async (email) => {
        if (email.includes('taken')) throw new AppError('AUTH_EMAIL_TAKEN', 'mock');
        if (email.includes('confirm')) return 'checkEmail';
        setSnapshot(fakeSnapshot('no-profile'));
        return 'signedIn';
      },
      // 가짜: 이메일에 limit 이면 너무 많이 요청, 링크 code 가 expired 면 만료, 새 비밀번호가 same 으로 시작하면 지금과 같음
      requestPasswordReset: async (email) => {
        if (email.includes('limit')) throw new AppError('AUTH_RATE_LIMIT', 'mock');
      },
      openPasswordResetLink: async (code) => {
        if (code === 'expired') throw new AppError('AUTH_RESET_LINK_INVALID', 'mock');
        setSnapshot(fakeSnapshot('1'));
      },
      changePassword: async (password) => {
        if (password.startsWith('same')) throw new AppError('AUTH_SAME_PASSWORD', 'mock');
      },
    }),
    [snapshot, fake],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
