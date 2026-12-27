// jest 전역 준비 (모든 테스트 전에). AsyncStorage 는 네이티브 모듈이라 jest 에선 패키지가 주는 가짜로
// (https://react-native-async-storage.github.io/async-storage/docs/advanced/jest). src/api 가 supabase.ts 를 거쳐 불러옴
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
