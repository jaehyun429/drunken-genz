// 탑 배치 (시안 "블럭 개수에 따른 탑 모양 예시") — 층 구성을 바꾸면 이 표도 같이
import { describe, expect, it } from '@jest/globals';

import { shapeSize, towerHeight, towerLayout, type Slot } from './tower';

// 같은 높이(윗면)끼리 묶어 위 → 아래로 '모양@x' 표시
function describeLayers(slots: Slot[]) {
  const layers = new Map<number, string[]>();
  for (const { shape, position: [x, y] } of slots) {
    const key = Math.round(y * 1000);
    layers.set(key, [...(layers.get(key) ?? []), x === 0 ? shape : `${shape}@${x}`]);
  }
  return [...layers.entries()].sort((a, b) => b[0] - a[0]).map(([, names]) => names.join(' '));
}

const PILLARS = 'pillar@-0.92 pillar@0.92';
const TOP = ['roof', 'block', 'beam', PILLARS, 'arch'];
const COUNTS = Array.from({ length: 16 }, (_, count) => count);

describe('towerLayout', () => {
  it.each([
    [0, ['roof']],
    [1, ['roof', 'block']],
    [2, ['roof', 'block', 'block']],
    [3, ['roof', 'block', 'block@-1 block@1']],
    [4, ['roof', 'block', 'beam', PILLARS]],
    [5, ['roof', 'block', 'beam', PILLARS, 'beam']],
    [6, [...TOP, 'beam']],
    [7, [...TOP, 'beam', 'block']],
    [8, [...TOP, 'beam', 'block', 'block']],
    [9, [...TOP, 'beam', 'block', 'block', 'beam']],
    [10, [...TOP, 'beam', 'block', 'block', 'beam', 'arch']],
    [11, [...TOP, 'beam', 'block', 'block', 'beam', 'arch', 'beam']],
    [12, [...TOP, 'beam', 'block', 'block', 'beam', 'arch', 'beam', 'block']],
    [13, [...TOP, 'beam', 'block', 'block', 'beam', 'arch', 'beam', 'block', 'block']],
    [14, [...TOP, 'beam', 'block', 'block', 'beam', 'arch', 'beam', 'block', 'block', 'beam']],
    [15, [...TOP, 'beam', 'block', 'block', 'beam', 'arch', 'beam', 'block', 'block', 'beam', 'arch']],
  ])('%i개의 층 구성', (count, layers) => {
    expect(describeLayers(towerLayout(count))).toEqual(layers);
  });

  it.each(COUNTS)('%i개: 칸 수 = 경험 + 지붕, 지붕이 첫 칸이자 맨 위', (count) => {
    const slots = towerLayout(count);
    expect(slots).toHaveLength(count + 1);
    expect(slots.filter((slot) => slot.shape === 'roof')).toEqual([slots[0]]);
    expect(towerHeight(slots)).toBeCloseTo(slots[0].position[1] + shapeSize('roof').h);
  });

  it.each(COUNTS)('%i개: 층 사이가 뜨거나 겹치지 않고 바닥은 0', (count) => {
    const slots = towerLayout(count);
    const bottoms = [...new Set(slots.map((slot) => slot.position[1]))].sort((a, b) => a - b);
    expect(bottoms[0]).toBeCloseTo(0);
    slots.forEach((slot) => {
      const top = slot.position[1] + shapeSize(slot.shape).h;
      const above = bottoms.find((y) => y > slot.position[1] + 1e-6);
      if (above !== undefined) expect(top).toBeCloseTo(above);
    });
  });

  it('나란한 두 블록은 서로 겹치지 않는다', () => {
    for (const count of COUNTS) {
      const slots = towerLayout(count);
      slots.forEach((left, i) => {
        const right = slots[i + 1];
        if (!right || right.position[1] !== left.position[1]) return;
        const gap = right.position[0] - left.position[0] - shapeSize(left.shape).w;
        expect(gap).toBeGreaterThanOrEqual(-1e-6);
      });
    }
  });
});
