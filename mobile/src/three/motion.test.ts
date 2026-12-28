import { describe, expect, it } from '@jest/globals';

import { cameraDistance, cameraYFor } from './camera';
import { assignBlocks, type BlockInput } from './display';
import { towerHeight, towerLayout } from './layouts/tower';
import { createTowerMotion } from './motion';
import { MOTION, SCENE_CAMERA } from './tuning';

const inputs = (count: number): BlockInput[] => Array.from({ length: count }, (_, i) => ({ id: `e${count - i}`, title: '', genre: '기타', done: true }));
const placed = (count: number) => assignBlocks(inputs(count), towerLayout(count));
function towerOf(count: number) {
  const motion = createTowerMotion();
  const set = (n: number) => motion.setBlocks(placed(n), towerHeight(placed(n)));
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) motion.step(1 / 60);
  };
  const at = (key: string) => motion.transform(motion.pieces().find((piece) => piece.key === key)!);
  set(count);
  return { motion, set, run, at };
}

describe('탑 움직임', () => {
  it('아래부터 떨어지고 다 쌓이면 제자리, 그 전에는 돌지 않는다', () => {
    const { motion, run, at } = towerOf(5);
    run(0.2);
    expect(at('e1').scaleY).toBeGreaterThan(0);
    expect(at('roof').scaleY).toBe(0);
    expect(at('e1').rotationY).toBe(0);
    run(4);
    expect(motion.settled()).toBe(true);
    for (const block of placed(5)) expect(at(block.id ?? 'roof').y).toBeCloseTo(block.position[1], 3);
    expect(at('e1').rotationY).toBeGreaterThan(0.5);
  });

  it('선택하면 회전이 멈추고 위·아래 모두 벌어지고, 풀면 돌아온다', () => {
    const { motion, run, at } = towerOf(5);
    run(4);
    motion.select('e4');
    run(3);
    const stopped = at('e4').rotationY;
    run(1);
    expect(at('e4').rotationY).toBeCloseTo(stopped, 3);
    const lift = (key: string) => at(key).y - placed(5).find((block) => (block.id ?? 'roof') === key)!.position[1];
    expect(lift('e4')).toBeCloseTo(MOTION.gap, 3);
    expect(lift('e5')).toBeCloseTo(MOTION.gap * 2, 3);
    expect(lift('roof')).toBeCloseTo(MOTION.gap * 2, 3);
    expect(lift('e3')).toBeCloseTo(0, 3);
    motion.select(null);
    run(3);
    expect(lift('roof')).toBeCloseTo(0, 3);
    expect(at('e4').rotationY).toBeGreaterThan(stopped + 0.5);
  });

  it('경험이 늘면 새 블록과 지붕만 떨어진다', () => {
    const { motion, set, run } = towerOf(6);
    run(5);
    set(7);
    expect(motion.pieces().filter((piece) => piece.age <= 0).map((piece) => piece.key)).toEqual(['roof', 'e7']);
  });

  it('높은 탑은 위에서부터 보이고 바닥까지만 내려간다', () => {
    const { motion } = towerOf(15);
    const height = towerHeight(placed(15));
    expect(motion.viewCenter()).toBeCloseTo(height - SCENE_CAMERA.viewHeight / 2);
    motion.scrollBy(1000);
    expect(motion.viewCenter()).toBeCloseTo(SCENE_CAMERA.viewHeight / 2);
  });
});

it('cameraYFor: 고른 점이 화면의 정해진 자리에 온다', () => {
  const distance = cameraDistance(9, 0.5);
  const tilt = Math.atan(SCENE_CAMERA.rise);
  const up = 3 - cameraYFor(3, 1, 0.48, distance);
  const ahead = distance - 1;
  const ndc = (Math.cos(tilt) * up + Math.sin(tilt) * ahead) / ((-Math.sin(tilt) * up + Math.cos(tilt) * ahead) * Math.tan(Math.PI / 12));
  expect((1 - ndc) / 2).toBeCloseTo(0.48);
});
