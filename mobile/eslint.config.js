// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const localRules = require('./eslint-rules');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  // 테스트 계정 값은 src/auth/devLogin.ts 에서만 읽는다 (__DEV__ 안에서만 — 배포 번들에 안 남게, ROADMAP P2-T3)
  {
    ignores: ['src/auth/devLogin.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.object.name='process'][object.property.name='env'][property.name=/^EXPO_PUBLIC_DEV_LOGIN_/]",
          message: '테스트 계정 값은 src/auth/devLogin.ts 의 devLoginCredentials() 로만 읽는다',
        },
      ],
    },
  },
  // 화면·부품은 색·글자 크기·간격을 직접 쓰지 않고 @/theme 토큰으로 (ROADMAP P3). 12/31 error 로 올림
  {
    files: ['app/**/*.tsx', 'src/features/**/*.tsx', 'src/ui/**/*.tsx'],
    plugins: { local: localRules },
    rules: { 'local/no-hardcoded-style': 'error' },
  },
  // 예외 5개 (12/31 하영 결정): 홈·보관소 블록은 시안의 동작이 앱과 달라 명금님 답(팀_질문 M-14)을 기다리느라 아직 옛 모양.
  // 시안을 입힐 때 그 파일을 여기서 지운다. 새 파일을 더 넣지 않기
  {
    files: [
      // 홈 시안 때 지움 (HOME-01)
      'src/features/home/screens/HomeScreen.tsx',
      'src/features/analysis/screens/AnalysisCard.tsx', // 홈에 뜨는 분석 카드
      'src/ui/wire.tsx', // 옛 부품, 홈만 씀 — 파일째 지움
      // 보관소 블록 시안 때 지움 (ARC-01)
      'src/features/archive/blocks/BlockView.tsx',
      'src/features/archive/blocks/lazyBlockView.tsx',
    ],
    rules: { 'local/no-hardcoded-style': 'warn' },
  },
  // 새 부품은 처음부터 토큰만 (P3-T4)
  {
    files: ['src/components/**/*.tsx'],
    plugins: { local: localRules },
    rules: { 'local/no-hardcoded-style': 'error' },
  },
]);
