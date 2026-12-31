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
  // 화면·부품은 색·글자 크기·간격을 직접 쓰지 않고 @/theme 토큰으로 (ROADMAP P3). 와이어프레임을 다 바꾸면 'error' 로 올린다
  {
    files: ['app/**/*.tsx', 'src/features/**/*.tsx', 'src/ui/**/*.tsx'],
    plugins: { local: localRules },
    rules: { 'local/no-hardcoded-style': 'warn' },
  },
  // 새 부품은 처음부터 토큰만 (P3-T4)
  {
    files: ['src/components/**/*.tsx'],
    plugins: { local: localRules },
    rules: { 'local/no-hardcoded-style': 'error' },
  },
]);
