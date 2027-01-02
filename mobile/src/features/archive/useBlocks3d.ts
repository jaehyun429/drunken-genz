// 보관소 3D 켜짐/꺼짐 로직 (ARC-01, 12/29 폰 3D) — 모양과 분리
// 3D 를 못 띄우면(BlockScene onUnavailable) 리스트로 바꾸고 이번 실행 동안 기억. 개발: GL 실패 흉내·다시 시도·성능 HUD
import { useCallback, useState } from 'react';

import { BLOCKS_SUPPORTED, PERF_BUDGET, setSimulateGlFailure, type BlockSceneFailure, type BlockSceneStats } from '@/three/lite';

import { FAILURE_TEXT, blocksFailure, setBlocksFailure, statsLine } from './blocks/blocks3d';

export function useBlocks3d() {
  const [failure, setFailure] = useState<BlockSceneFailure | null>(blocksFailure);
  const [stats, setStats] = useState<BlockSceneStats | null>(null);
  // BlockView 를 새로 그리게 (다시 시도·실패 흉내)
  const [mountKey, setMountKey] = useState(0);

  const onUnavailable = useCallback((reason: BlockSceneFailure) => {
    setBlocksFailure(reason);
    setFailure(reason);
  }, []);

  return {
    // 이 기기에서 3D 를 쓸 수 있는지 (플랫폼 + 이번 실행에서 실패 안 함)
    available: BLOCKS_SUPPORTED && !failure,
    failureText: failure ? FAILURE_TEXT[failure] : null,
    onUnavailable,
    mountKey,
    // 1초에 한 번 (SPEC 5장: 매 프레임 setState 금지)
    onStats: __DEV__ ? setStats : undefined,
    hud: __DEV__ && stats ? statsLine(stats, PERF_BUDGET) : null,
    simulateFailure: () => {
      setSimulateGlFailure(true);
      setMountKey((k) => k + 1);
    },
    retry: () => {
      setSimulateGlFailure(false);
      setBlocksFailure(null);
      setFailure(null);
      setStats(null);
      setMountKey((k) => k + 1);
    },
  };
}
