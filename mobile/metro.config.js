// Expo 기본 설정 + .glb 를 에셋으로 읽기 (3D 세션). 그 외 설정은 바꾸지 않는다
// 예외 1개 (12/29 하영 OK, 앱 세션): three 를 모든 플랫폼에서 three/build/three.module.js 한 벌로 묶음 — 아래 resolveRequest
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('glb');

// r3f native 가 require('three') → three.cjs → process.emitWarning (Hermes 에 없음) 으로 죽음 + three 두 벌 방지.
// 'three' (꼭 그 이름만) 을 ESM 빌드 하나로. 'three/examples/...' 같은 하위 경로는 그대로
const THREE_ESM = path.resolve(__dirname, 'node_modules/three/build/three.module.js');
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') return { type: 'sourceFile', filePath: THREE_ESM };
  return upstream ? upstream(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
