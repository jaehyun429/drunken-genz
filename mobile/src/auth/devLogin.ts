// 개발용 테스트 계정 (ROUTING 0.6, ROADMAP P2-T3). EXPO_PUBLIC_DEV_LOGIN_* 를 읽는 곳은 이 파일 하나 (eslint 가 다른 곳을 막음)
// EXPO_PUBLIC_* 는 번들에 박히므로 3겹으로 막는다:
//   1) __DEV__ 가 false(배포 빌드·웹 export)면 아래 삼항의 앞쪽이 통째로 지워진다 — 값이 번들에 안 남음
//   2) eslint no-restricted-syntax: 이 파일 밖에서 process.env.EXPO_PUBLIC_DEV_LOGIN_* 금지
//   3) npm run check:secrets: 배포용 번들(웹·안드로이드)에 .env.local 의 값이 없는지 검사
export type DevLogin = { email: string; password: string };

const raw = __DEV__
  ? { email: process.env.EXPO_PUBLIC_DEV_LOGIN_EMAIL, password: process.env.EXPO_PUBLIC_DEV_LOGIN_PASSWORD }
  : null;

// 둘 다 있어야 자동 로그인. 없으면 null (화면에 이유를 글자로)
export function devLoginCredentials(): DevLogin | null {
  if (!raw?.email || !raw.password) return null;
  return { email: raw.email, password: raw.password };
}
