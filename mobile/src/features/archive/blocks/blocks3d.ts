// 폰 3D 켜짐/꺼짐 + 개발 HUD (12/29 2차-a). 순수 함수·앱 실행 동안의 상태만 — 테스트 blocks3d.test.ts
// 타입만 가져옴 — 값을 import 하면 3D 라이브러리가 따라와 테스트가 못 돎. 예산은 부르는 쪽이 넘김 (@/three PERF_BUDGET)
import type { BlockSceneFailure, BlockSceneStats } from '@/three/lite';

export type PerfBudget = { calls: number; triangles: number; fpsTarget: number; fpsFloor: number };

// 이번 실행에서 3D 를 못 띄웠으면 다시 켤 때까지 리스트 (탭을 오가도 다시 시도하지 않게)
let failedThisRun: BlockSceneFailure | null = null;
export const blocksFailure = () => failedThisRun;
export function setBlocksFailure(reason: BlockSceneFailure | null) {
  failedThisRun = reason;
}

export const FAILURE_TEXT: Record<BlockSceneFailure, string> = {
  error: '이 폰에서 3D 를 띄우지 못했어요',
  assets: '3D 블록 파일을 불러오지 못했어요',
  timeout: '3D 를 띄우는 데 너무 오래 걸려요',
  load: '3D 를 불러오지 못했어요',
};

// "draw 5/7 · tris 12.3k/20k · fps 58" + 예산을 넘었는지
export function statsLine(s: BlockSceneStats, budget: PerfBudget): { text: string; over: boolean } {
  const over = s.calls > budget.calls || s.triangles > budget.triangles || s.fps < budget.fpsFloor;
  const tris = s.triangles >= 1000 ? `${(s.triangles / 1000).toFixed(1)}k` : String(s.triangles);
  return { text: `draw ${s.calls}/${budget.calls} · tris ${tris}/${budget.triangles / 1000}k · fps ${s.fps} (목표 ${budget.fpsTarget}, 하한 ${budget.fpsFloor})`, over };
}
