import { describe, expect, it } from '@jest/globals';

import { blocksFailure, setBlocksFailure, statsLine } from './blocks3d';

// SPEC 5장 (@/three PERF_BUDGET 과 같은 값)
const budget = { calls: 7, triangles: 20_000, fpsTarget: 60, fpsFloor: 30 };

describe('폰 3D 상태·HUD', () => {
  it('예산 안 / 넘음 (SPEC 5장 draw ≤ 7 · tris ≤ 20k · fps ≥ 30)', () => {
    expect(statsLine({ calls: 5, triangles: 12345, fps: 58 }, budget)).toEqual({ text: 'draw 5/7 · tris 12.3k/20k · fps 58 (목표 60, 하한 30)', over: false });
    expect(statsLine({ calls: 8, triangles: 100, fps: 60 }, budget).over).toBe(true);
    expect(statsLine({ calls: 5, triangles: 100, fps: 20 }, budget).over).toBe(true);
  });

  it('이번 실행 동안 실패를 기억', () => {
    expect(blocksFailure()).toBeNull();
    setBlocksFailure('timeout');
    expect(blocksFailure()).toBe('timeout');
    setBlocksFailure(null);
  });
});
