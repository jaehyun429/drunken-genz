// EXPO_PUBLIC_DEV_SESSION 해석 한 곳 (ROUTING 0.5, 12/26 하영 결정)
//   real       → 진짜 Supabase 세션 (P2-T3)
//   0 / 1 / no-profile → 가짜 세션 + mock 저장소 (Supabase 를 부르지 않음)
// 비었거나 모르는 값이면 '1' (RULES: 기본값 + 경고)
export const FAKE_SESSIONS = ['0', '1', 'no-profile'] as const;
export type FakeSession = (typeof FAKE_SESSIONS)[number];
export type SessionMode = { kind: 'real' } | { kind: 'fake'; fake: FakeSession };

export function parseSessionMode(value: string | undefined): SessionMode {
  if (value === 'real') return { kind: 'real' };
  if ((FAKE_SESSIONS as readonly string[]).includes(value ?? '')) return { kind: 'fake', fake: value as FakeSession };
  if (value && __DEV__) console.warn(`[모르는 값] EXPO_PUBLIC_DEV_SESSION = ${JSON.stringify(value)} → '1' (아는 값: real, ${FAKE_SESSIONS.join(', ')})`);
  return { kind: 'fake', fake: '1' };
}

// 번들에 박히는 값이라 앱이 켜진 동안 안 바뀐다. process.env.EXPO_PUBLIC_* 는 이렇게 그대로 적어야 Expo 가 값을 넣는다
export const SESSION_MODE: SessionMode = parseSessionMode(process.env.EXPO_PUBLIC_DEV_SESSION);
