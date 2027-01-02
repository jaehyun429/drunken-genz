import { describe, expect, it } from '@jest/globals';

import { assignBlocks, type BlockInput } from './display';
import { towerLayout } from './layouts/tower';

// 최신 → 오래된 순. id 는 e(개수) … e1
const inputs = (count: number, patch: Partial<BlockInput> = {}): BlockInput[] =>
  Array.from({ length: count }, (_, i) => ({ id: `e${count - i}`, title: '', genre: '기타', done: true, ...patch }));

describe('assignBlocks', () => {
  it('최신 경험이 지붕 바로 아래, 같은 층은 왼쪽이 더 최신', () => {
    const blocks = assignBlocks(inputs(4), towerLayout(4));
    expect(blocks.map((block) => [block.shape, block.id])).toEqual([
      ['roof', null], ['block', 'e4'], ['beam', 'e3'], ['pillar', 'e2'], ['pillar', 'e1'],
    ]);
    expect(blocks[3].position[0]).toBeLessThan(0);
  });

  it('완성은 페인트 + 색, 미완성은 나무 (색 없음)', () => {
    const [newest, oldest] = inputs(2);
    const blocks = assignBlocks([{ ...newest, done: false, color: 'BLUE' }, { ...oldest, color: 'GREEN' }], towerLayout(2));
    expect(blocks[1]).toMatchObject({ id: 'e2', finish: 'wood', color: null });
    expect(blocks[2]).toMatchObject({ id: 'e1', finish: 'paint', color: 'GREEN' });
  });

  it.each([0, 1, 6, 15])('%i개: 지붕은 경험과 상관없이 빨강 페인트', (count) => {
    const [roof] = assignBlocks(inputs(count, { done: false, color: 'BLUE' }), towerLayout(count));
    expect(roof).toMatchObject({ shape: 'roof', id: null, finish: 'paint', color: 'RED' });
  });

  it('임시 색 규칙: 경험이 늘어도 기존 경험의 색은 그대로', () => {
    const colorsById = (count: number) =>
      Object.fromEntries(assignBlocks(inputs(count), towerLayout(count)).map((block) => [block.id, block.color]));
    expect(colorsById(5)).toMatchObject({ e1: 'RED', e2: 'YELLOW', e3: 'GREEN', e4: 'BLUE', e5: 'RED' });
    expect(colorsById(12)).toMatchObject(colorsById(5));
  });

  it('배치는 건드리지 않고, 개수가 다르면 오류', () => {
    const slots = towerLayout(7);
    assignBlocks(inputs(7), slots).forEach((block, i) => expect(block).toMatchObject(slots[i]));
    expect(() => assignBlocks(inputs(6), slots)).toThrow('칸 7개에 경험 6개');
  });
});
