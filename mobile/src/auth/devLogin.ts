// 개발용 테스트 계정 (ROUTING 0.6, ROADMAP P2-T3). EXPO_PUBLIC_DEV_LOGIN_* 를 읽는 곳은 이 파일 하나 (eslint 가 다른 곳을 막음)
// 계정 2 (_2, 12/29): Q&A 처럼 두 사람이 필요한 확인용. 값이 없으면 전환 버튼을 숨김. 가입은 앱 화면으로 하영이 한 번
// EXPO_PUBLIC_* 는 번들에 박히므로 3겹으로 막는다:
//   1) __DEV__ 가 false(배포 빌드·웹 export)면 아래 삼항의 앞쪽이 통째로 지워진다 — 값이 번들에 안 남음
//   2) eslint no-restricted-syntax: 이 파일 밖에서 process.env.EXPO_PUBLIC_DEV_LOGIN_* 금지 (_2 도 같은 접두어라 걸림)
//   3) npm run check:secrets: 배포용 번들(웹·안드로이드)에 .env.local 의 값이 없는지 검사 (_2 포함)
export type DevLogin = { email: string; password: string };
export type DevAccount = 1 | 2;

const raw = __DEV__
  ? {
      1: { email: process.env.EXPO_PUBLIC_DEV_LOGIN_EMAIL, password: process.env.EXPO_PUBLIC_DEV_LOGIN_PASSWORD },
      2: { email: process.env.EXPO_PUBLIC_DEV_LOGIN_EMAIL_2, password: process.env.EXPO_PUBLIC_DEV_LOGIN_PASSWORD_2 },
    }
  : null;

// 둘 다 있어야 로그인. 없으면 null (화면에 이유를 글자로)
export function devLoginCredentials(account: DevAccount = 1): DevLogin | null {
  const c = raw?.[account];
  if (!c?.email || !c.password) return null;
  return { email: c.email, password: c.password };
}

// 지금 로그인한 이메일이 몇 번 계정인지 (모르면 null). 이메일은 화면에 그리지 않는다
export function devAccountOf(email: string | null | undefined): DevAccount | null {
  if (!email) return null;
  const lower = email.toLowerCase();
  if (devLoginCredentials(1)?.email.toLowerCase() === lower) return 1;
  if (devLoginCredentials(2)?.email.toLowerCase() === lower) return 2;
  return null;
}
