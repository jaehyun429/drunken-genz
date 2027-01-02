// 3D 모듈의 가벼운 공개 API (12/29) — three·r3f 를 import 하지 않는다. 앱이 시작할 때 불러도 3D 라이브러리가 안 따라옴
// 무거운 쪽(BlockScene)은 '@/three' 에서, 앱은 보기 화면에서만 지연 로딩한다 (features/archive/blocks/lazyBlockView.tsx)
export { setSimulateGlFailure } from './devFlags';
export { PERF_BUDGET } from './tuning';
export type { BlockSceneFailure, BlockSceneProps, BlockSceneStats } from './BlockScene.types';

// 이 플랫폼에 3D 코드가 있는지 (웹·폰 둘 다, 12/29 expo-gl). 실제로 뜨는지는 BlockScene onUnavailable 이 알려 줌
export const BLOCKS_SUPPORTED: boolean = true;
