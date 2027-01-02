// npm run start:team 전용 (scripts/start-team.sh 가 EXPO_OVERRIDE_METRO_CONFIG 로 고름). 평소 개발·빌드는 metro.config.js
// 개발용 번들(dev=true)은 expo/virtual/env 모듈에 .env.local 의 EXPO_PUBLIC_* 를 통째로 넣는다 — 테스트 계정도.
// 터널은 공개 주소라 누가 dev=true 로 받아도 값이 없게 그 모듈을 비운다. 배포 모드(--no-dev) 번들은 이 모듈을 안 쓴다
const config = require('./metro.config');

const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (/(^|\/)expo\/virtual\/env(\.js)?$/.test(moduleName)) return { type: 'empty' };
  return upstream(context, moduleName, platform);
};

// /.env.local.bundle 처럼 파일을 직접 달라고 해도 못 찾게 Metro 눈에서 .env* 를 가린다
config.resolver.blockList = [config.resolver.blockList ?? []].flat().concat(/(^|[/\\])\.env[^/\\]*$/);

module.exports = config;
