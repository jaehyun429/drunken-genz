// 개발용 계정 1·2 (12/29). jest 는 __DEV__ = true, 값은 .env.local 이 아니라 여기서 넣음
import { afterEach, describe, expect, it, jest } from '@jest/globals';

const KEYS = ['EXPO_PUBLIC_DEV_LOGIN_EMAIL', 'EXPO_PUBLIC_DEV_LOGIN_PASSWORD', 'EXPO_PUBLIC_DEV_LOGIN_EMAIL_2', 'EXPO_PUBLIC_DEV_LOGIN_PASSWORD_2'] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));

function load(env: Partial<Record<(typeof KEYS)[number], string>>) {
  for (const k of KEYS) {
    if (env[k] === undefined) delete process.env[k];
    else process.env[k] = env[k];
  }
  let mod: typeof import('./devLogin') | undefined;
  jest.isolateModules(() => {
    mod = jest.requireActual<typeof import('./devLogin')>('./devLogin');
  });
  return mod!;
}

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe('개발용 계정', () => {
  it('계정 2 값이 없으면 null (전환 버튼 숨김)', () => {
    const m = load({ EXPO_PUBLIC_DEV_LOGIN_EMAIL: 'a@x.com', EXPO_PUBLIC_DEV_LOGIN_PASSWORD: 'p' });
    expect(m.devLoginCredentials(1)).toEqual({ email: 'a@x.com', password: 'p' });
    expect(m.devLoginCredentials(2)).toBeNull();
  });

  it('지금 이메일이 몇 번 계정인지 (대소문자 무시)', () => {
    const m = load({ EXPO_PUBLIC_DEV_LOGIN_EMAIL: 'a@x.com', EXPO_PUBLIC_DEV_LOGIN_PASSWORD: 'p', EXPO_PUBLIC_DEV_LOGIN_EMAIL_2: 'a+test2@x.com', EXPO_PUBLIC_DEV_LOGIN_PASSWORD_2: 'q' });
    expect(m.devAccountOf('A@x.com')).toBe(1);
    expect(m.devAccountOf('a+test2@x.com')).toBe(2);
    expect(m.devAccountOf('other@x.com')).toBeNull();
    expect(m.devAccountOf(null)).toBeNull();
  });
});
