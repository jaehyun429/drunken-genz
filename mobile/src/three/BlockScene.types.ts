import type { BlockInput } from './display';

export type BlockSceneStats = { calls: number; triangles: number; fps: number };

// 앱 화면이 3D 를 쓰는 유일한 방법 (SPEC 7장 공개 계약)
export type BlockSceneProps = {
  layout: 'tower'; // 'home' 은 시안이 온 뒤 (SPEC 2.1)
  blocks: BlockInput[]; // 오래된 것 → 최신. 최신이 지붕 바로 아래
  selectedId: string | null; // 앱이 들고 있는 선택
  onSelect: (id: string | null) => void; // 길게 누르면 id, 선택 중에 다른 곳을 누르면 null
  active: boolean; // false 면 그리기를 멈춘다 (탭이 안 보일 때)
  replayKey?: number; // 바뀌면 낙하를 다시
  onStats?: (stats: BlockSceneStats) => void; // 개발용 HUD
};
