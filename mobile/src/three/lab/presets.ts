// 탑 장면에 넣을 가짜 경험 (최신 → 오래된 순)
import type { BlockInput } from '../display';
import type { PaintColor } from '../theme';

export const TOWER_PRESETS = [
  { key: 'mockup', label: '시안 재현' },
  { key: 'order', label: '임시 색 규칙 (전부 완성)' },
  { key: 'mixed', label: '임시 색 규칙 (3개마다 미완성)' },
] as const;
export type TowerPreset = (typeof TOWER_PRESETS)[number]['key'];

const WOOD = 'WOOD';
type MockupPaint = PaintColor | typeof WOOD;

// 시안 그림의 색. 위 → 아래, 왼쪽 → 오른쪽
const MOCKUP_SMALL: readonly (readonly MockupPaint[])[] = [
  [],
  [WOOD],
  [WOOD, 'GREEN'],
  [WOOD, 'GREEN', 'YELLOW'],
  [WOOD, 'RED', 'GREEN', 'YELLOW'],
  [WOOD, 'RED', 'GREEN', 'YELLOW', 'BLUE'],
];
const MOCKUP_TALL: readonly MockupPaint[] = [WOOD, 'RED', 'GREEN', 'YELLOW', 'BLUE', 'YELLOW', 'RED', 'BLUE', 'GREEN', 'YELLOW'];

export function presetInputs(preset: TowerPreset, count: number): BlockInput[] {
  const mockup = MOCKUP_SMALL[count] ?? MOCKUP_TALL;
  return Array.from({ length: count }, (_, i) => {
    const base = { id: `fake-${count - i}`, title: `가짜 경험 ${count - i}`, genre: '기타' };
    if (preset === 'mockup') {
      // 11개부터는 시안에 없어서 임시 색 규칙을 따른다
      const paint = mockup[i];
      return paint === WOOD ? { ...base, done: false } : { ...base, done: true, color: paint };
    }
    return { ...base, done: preset === 'order' || i % 3 !== 0 };
  });
}
