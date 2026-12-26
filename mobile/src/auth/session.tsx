// 세션 Provider (ROUTING 0.5, 6장). 가드는 이 값만 본다.
// EXPO_PUBLIC_DEV_SESSION (src/auth/sessionMode.ts):
//   real              → 진짜 Supabase 세션 (P2-T3). __DEV__ 에서 앱을 켤 때 저장된 세션이 없으면 테스트 계정으로 자동 로그인
//   0 / 1 / no-profile → 가짜 세션 (뼈대 1차, mock). Supabase 를 부르지 않는다
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { AppError, fromDbError, isAppError } from '@/api/AppError';
import { setAuthHooks } from '@/api/client';
import { getDb, unwrapDbMaybe } from '@/api/supabase';

import { devLoginCredentials } from './devLogin';
import { SESSION_MODE, type FakeSession } from './sessionMode';

export type SessionState = {
  mode: 'real' | 'fake';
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
  // 온보딩 프로필 만들기 (PRF-⑨, P2-T3b). 닉네임은 검사·앞뒤 공백 정리가 끝난 값. 실패하면 AppError 를 던진다
  // real: profile 행 insert (명세 1.7, 앱 직접) → 성공하면 profile=true 라 가드가 (app) 으로 보낸다 / 가짜: 메모리에서만
  createProfile: (nickname: string) => Promise<void>;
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
      loading: false,
      error: null,
      signOut: async () => setSnapshot(fakeSnapshot('0')),
      devSignIn: async () => setSnapshot(fakeSnapshot(fake === '0' ? '1' : fake)),
      createProfile: async () => setSnapshot((s) => (s.session ? { ...s, profile: true } : s)),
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
async function hasProfile(userId: string): Promise<boolean> {
  const row = unwrapDbMaybe(await getDb().from('profile').select('user_id').eq('user_id', userId).maybeSingle());
  return row !== null;
}

function RealSessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Snapshot & { loading: boolean; error: string | null }>({
    session: false,
    profile: false,
    userId: null,
    loading: true,
    error: null,
  });
  // 자동 로그인은 앱을 켤 때 한 번만 (로그아웃한 뒤 바로 다시 들어가지 않게 — 로그아웃 → (auth) 를 확인할 수 있어야 함)
  const triedAutoLogin = useRef(false);

  const signInWithDevAccount = useCallback(async () => {
    const creds = devLoginCredentials();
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
    });

    let alive = true;
    // 세션이 바뀔 때마다 (처음 복원·로그인·로그아웃·토큰 갱신) profile 을 다시 확인
    const { data: sub } = db.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === 'TOKEN_REFRESHED') return; // 같은 사람, 다시 볼 것 없음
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
            // profile 을 못 읽으면 온보딩으로 보내지 않고 이유를 보여준다 (없음과 못 읽음은 다름)
            if (alive) setState({ session: true, profile: false, userId, loading: false, error: `profile 조회 실패 — ${reason(error)}` });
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
      signOut: async () => {
        // TODO(P2-T10b): 로그아웃 전에 이 기기의 push_device 행 삭제 (CLAUDE.md 11장)
        const { error } = await getDb().auth.signOut();
        if (error) setState((s) => ({ ...s, error: `로그아웃 실패: ${error.message}` }));
      },
      devSignIn: async () => {
        setState((s) => ({ ...s, error: null }));
        await signInWithDevAccount().catch((error: unknown) => setState((s) => ({ ...s, error: reason(error) })));
      },
      createProfile: async (nickname) => {
        const userId = state.userId;
        if (!state.session || !userId) throw new AppError('UNAUTHENTICATED', '로그인 안 됨');
        // user_id 는 안 보낸다 — DB 기본값 auth.uid() (명세 1.7). 팀 DB 에 진짜 행이 생긴다
        const { error } = await getDb().from('profile').insert({ nickname });
        // 23505 = 이미 있음 (다른 기기에서 먼저 만듦 등) → 실패로 보지 않고 다시 읽는다
        if (error && error.code !== '23505') throw fromDbError(error);
        if (!(await hasProfile(userId))) throw new AppError('UNKNOWN', '저장했는데 profile 을 다시 못 읽음');
        setState((s) => ({ ...s, profile: true, error: null }));
      },
    }),
    [state, signInWithDevAccount],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession 은 SessionProvider 안에서만 쓴다');
  return value;
}
