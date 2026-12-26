// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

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
]);
