// 세션 Provider (ROUTING 0.5, 6장). 가드는 이 값만 본다.
// EXPO_PUBLIC_DEV_SESSION (src/auth/sessionMode.ts):
//   real              → 진짜 Supabase 세션 (P2-T3). __DEV__ 에서 앱을 켤 때 저장된 세션이 없으면 테스트 계정으로 자동 로그인
//   0 / 1 / no-profile → 가짜 세션 (뼈대 1차, mock). Supabase 를 부르지 않는다
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { AppError, isAppError } from '@/api/AppError';
import { setAuthHooks } from '@/api/client';
import { createMyProfile } from '@/api/real/profile';
import { getDb, unwrapDbMaybe } from '@/api/supabase';
import { forgetThisDevice } from '@/features/notifications/pushDevice';

import { devAccountOf, devLoginCredentials, type DevAccount } from './devLogin';
import { fromAuthError, signUpOutcome, type SignUpResult } from './emailAuth';
import { SESSION_MODE, type FakeSession } from './sessionMode';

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
};

// 가짜 세션의 내 id. 뼈대에서 /user/{내 id} → /profile 확인용 (screens.ts 의 MOCK_ID.me)
export const DEV_USER_ID = 'user-me';

type Snapshot = Pick<SessionState, 'session' | 'profile' | 'userId'>;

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

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  return SESSION_MODE.kind === 'real' ? (
    <RealSessionProvider>{children}</RealSessionProvider>
  ) : (
    <FakeSessionProvider fake={SESSION_MODE.fake}>{children}</FakeSessionProvider>
  );
}

// 가짜: 처음 값은 env, 로그아웃·다시 로그인은 메모리에서만 (앱을 다시 켜면 env 값으로)
function FakeSessionProvider({ fake, children }: { fake: FakeSession; children: ReactNode }) {
  const [snapshot, setSnapshot] = useState(() => fakeSnapshot(fake));
  const value = useMemo<SessionState>(
    () => ({
      mode: 'fake',
      ...snapshot,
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
    }),
    [snapshot, fake],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

function reason(error: unknown): string {
  if (isAppError(error)) return `${error.code}${error.message ? `: ${error.message}` : ''}`;
  if (error instanceof Error) return error.message;
  return String(error);
}

// 내 profile 행이 있는지 (본인 행만 읽힘 — RLS). 읽기만
// queryClient 를 거치지 않는 유일한 읽기 → 다시 시도(3번, 1·2·4초)를 여기서만 켠다 (기본은 supabase.ts 에서 끔). 없으면 한 번만 삐끗해도 '연결 실패' 화면
async function hasProfile(userId: string): Promise<boolean> {
  const row = unwrapDbMaybe(await getDb().from('profile').select('user_id').eq('user_id', userId).maybeSingle().retry(true));
  return row !== null;
}

function RealSessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Snapshot & { loading: boolean; error: string | null; profileCheckFailed?: boolean }>({
    session: false,
    profile: false,
    userId: null,
    loading: true,
    error: null,
  });
  // __DEV__: 지금 로그인한 게 개발용 계정 1·2 중 무엇인지 (전환 버튼 글자용, 이메일은 안 들고 있음)
  const [devAccount, setDevAccount] = useState<DevAccount | null>(null);
  // 자동 로그인은 앱을 켤 때 한 번만 (로그아웃한 뒤 바로 다시 들어가지 않게 — 로그아웃 → (auth) 를 확인할 수 있어야 함)
  const triedAutoLogin = useRef(false);

  const signInWithDevAccount = useCallback(async (account: DevAccount = 1) => {
    const creds = devLoginCredentials(account);
    // 변수 이름을 글자로 넣지 않는다 — check:secrets 가 배포 번들에서 이름도 찾는다
    if (!creds) throw new Error('.env.local 의 테스트 계정(이메일·비밀번호)이 비어 있음 (개발 빌드에서만 읽음)');
    const { error } = await getDb().auth.signInWithPassword(creds);
    if (error) throw new Error(`로그인 실패: ${error.code ?? error.status ?? ''} ${error.message}`.trim());
  }, []);

  useEffect(() => {
    let db: ReturnType<typeof getDb>;
    try {
      db = getDb();
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error: reason(error) }));
      return;
    }

    // 서버(FastAPI) 호출에 이 세션의 토큰을 붙이고, 401 이면 로그아웃 (client.ts 한 곳)
    setAuthHooks({
      getAccessToken: async () => (await db.auth.getSession()).data.session?.access_token ?? null,
      onUnauthenticated: () => void db.auth.signOut(),
      // 서버 401 이면 로그아웃 전에 한 번 갱신 (client.ts 가 여러 401 을 한 번으로 묶음)
      refreshSession: async () => {
        const { data, error } = await db.auth.refreshSession();
        return !error && !!data.session;
      },
    });

    let alive = true;
    // 세션이 바뀔 때마다 (처음 복원·로그인·로그아웃·토큰 갱신) profile 을 다시 확인
    const { data: sub } = db.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      // 12/28 원인 찾기: 로그아웃이 서버 401 때문인지 Supabase(갱신 실패 등) 때문인지 (개발 로그, 토큰은 안 찍음)
      if (__DEV__ && event !== 'INITIAL_SESSION') console.warn('[세션]', event, session ? '세션 있음' : '세션 없음');
      if (event === 'TOKEN_REFRESHED') return; // 같은 사람, 다시 볼 것 없음
      if (__DEV__) setDevAccount(devAccountOf(session?.user.email));
      const userId = session?.user.id ?? null;
      if (!userId) {
        if (event === 'INITIAL_SESSION' && !triedAutoLogin.current && __DEV__) {
          triedAutoLogin.current = true;
          signInWithDevAccount().catch((error: unknown) => {
            if (alive) setState({ session: false, profile: false, userId: null, loading: false, error: reason(error) });
          });
          return; // 로그인되면 SIGNED_IN 으로 다시 들어온다
        }
        setState({ session: false, profile: false, userId: null, loading: false, error: null });
        return;
      }
      triedAutoLogin.current = true;
      // onAuthStateChange 안에서 바로 Supabase 를 다시 부르면 막힐 수 있어 (supabase-js 안내) 다음 차례로 미룬다
      setTimeout(() => {
        hasProfile(userId)
          .then((profile) => alive && setState({ session: true, profile, userId, loading: false, error: null }))
          .catch((error: unknown) => {
            // profile 을 못 읽으면 온보딩으로 보내지 않고 이유 + 다시 시도 (없음과 못 읽음은 다름 — 12/29 P6 오프라인에서 온보딩으로 가던 버그)
            if (alive) setState({ session: true, profile: false, userId, loading: false, error: `profile 조회 실패 — ${reason(error)}`, profileCheckFailed: true });
          });
      }, 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [signInWithDevAccount]);

  const value = useMemo<SessionState>(
    () => ({
      mode: 'real',
      ...state,
      status: sessionStatus(state),
      signOut: async () => {
        // 로그아웃 전에 이 기기의 push_device 행 삭제 (CLAUDE.md 11장, N7). 토큰 저장은 2차 빌드(T10b) — 지금은 지울 행이 없음
        if (state.userId) await forgetThisDevice(state.userId);
        const { error } = await getDb().auth.signOut();
        if (error) setState((s) => ({ ...s, error: `로그아웃 실패: ${error.message}` }));
      },
      devSignIn: async () => {
        setState((s) => ({ ...s, error: null }));
        await signInWithDevAccount().catch((error: unknown) => setState((s) => ({ ...s, error: reason(error) })));
      },
      devAccount,
      retryProfileCheck: () => {
        const userId = state.userId;
        if (!userId) return;
        setState((s) => ({ ...s, loading: true }));
        hasProfile(userId)
          .then((profile) => setState({ session: true, profile, userId, loading: false, error: null, profileCheckFailed: false }))
          .catch((error: unknown) => setState({ session: true, profile: false, userId, loading: false, error: `profile 조회 실패 — ${reason(error)}`, profileCheckFailed: true }));
      },
      hasSecondDevAccount: __DEV__ && !!devLoginCredentials(2),
      devSwitchAccount: async () => {
        if (!__DEV__ || !devLoginCredentials(2)) return;
        const next: DevAccount = devAccount === 2 ? 1 : 2;
        setState((s) => ({ ...s, error: null }));
        if (state.userId) await forgetThisDevice(state.userId);
        await getDb().auth.signOut();
        await signInWithDevAccount(next).catch((error: unknown) => setState((s) => ({ ...s, error: reason(error) })));
      },
      createProfile: async (nickname) => {
        const userId = state.userId;
        if (!state.session || !userId) throw new AppError('UNAUTHENTICATED', '로그인 안 됨');
        // 팀 DB 에 진짜 행이 생긴다. 23505 를 제약 이름으로 나누는 규칙은 createMyProfile 한 곳 (남이 쓰는 닉네임은 실패)
        await createMyProfile(
          { insert: (nick) => getDb().from('profile').insert({ nickname: nick }), exists: () => hasProfile(userId) },
          nickname,
        );
        setState((s) => ({ ...s, profile: true, error: null }));
      },
      // 성공하면 onAuthStateChange(SIGNED_IN) 가 profile 을 보고 가드를 정한다
      signInWithEmail: async (email, password) => {
        const { error } = await getDb().auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw fromAuthError(error);
      },
      // TODO(기획·소윤): 확인 메일 링크가 돌아올 곳(Site URL·딥링크) 없음 — 링크를 누르면 확인은 되고, 앱으로 돌아와 로그인
      signUpWithEmail: async (email, password) => {
        const { data, error } = await getDb().auth.signUp({ email: email.trim(), password });
        if (error) throw fromAuthError(error);
        return signUpOutcome(data);
      },
    }),
    [state, signInWithDevAccount, devAccount],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession 은 SessionProvider 안에서만 쓴다');
  return value;
}
