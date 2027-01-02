// 3D 모듈 공개 API. 앱 화면은 여기서 내보낸 것만 쓴다 (SPEC 7장)
// ⚠ 이 파일은 three·r3f 를 불러옴 → 앱은 지연 로딩으로만. 시작 때 필요한 값(BLOCKS_SUPPORTED 등)은 '@/three/lite' (12/29)
export { BlockScene, BLOCKS_SUPPORTED } from './BlockScene';
export type { BlockSceneFailure, BlockSceneProps, BlockSceneStats } from './BlockScene.types';
export { setSimulateGlFailure } from './devFlags';
export { PERF_BUDGET } from './tuning';
export type { BlockInput } from './display';
