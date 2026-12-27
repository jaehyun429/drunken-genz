// Expo 기본 설정 + .glb 를 에셋으로 읽기. 그 외 설정은 바꾸지 않는다
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('glb');

module.exports = config;
