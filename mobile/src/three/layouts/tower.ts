// 탑 배치 — 무엇이 어디에 놓이는지. 경험 개수로만 정해지고, 색·완성 여부는 ../display.ts 가 붙인다
// TODO(디자인): Q1~Q3 확인 대기. 답이 오면 이 파일의 표만 고친다
import manifest from '../../../assets/three/models/manifest.json';

export type Shape = 'roof' | 'block' | 'pillar' | 'beam' | 'arch';
export type BlockShape = Exclude<Shape, 'roof'>;
export type Vec3 = [number, number, number];
// position 은 블록 바닥 중앙. 탑 바닥이 y = 0, 정면이 +z
export type Slot = { shape: Shape; position: Vec3; rotation: Vec3 };

// 한 층: 왼쪽 → 오른쪽
type Layer = readonly BlockShape[];

// 0~5개: 개수별 층 구성 (위 → 아래, 지붕 제외)
const SMALL_TOWERS: readonly (readonly Layer[])[] = [
  [],
  [['block']],
  [['block'], ['block']],
  [['block'], ['block', 'block']],
  [['block'], ['beam'], ['pillar', 'pillar']],
  [['block'], ['beam'], ['pillar', 'pillar'], ['beam']],
];
// 6개부터: 맨 위 구역(경험 5개) 아래로 반복 구역을 한 층에 하나씩. 랜덤 금지
const TOP_ZONE: readonly Layer[] = [['block'], ['beam'], ['pillar', 'pillar'], ['arch']];
const TOP_ZONE_COUNT = 5;
const REPEAT_ZONE: readonly BlockShape[] = ['beam', 'block', 'block', 'beam', 'arch'];

// 한 층에 둘일 때 중심의 x (왼쪽은 음수). 시안에서 잰 값
const PAIR_X: Partial<Record<BlockShape, number>> = { block: 1, pillar: 0.92 };

export function shapeSize(shape: Shape) {
  return manifest.models[shape === 'roof' ? shape : (`painted-${shape}` as const)].size;
}

function layersFor(count: number): readonly Layer[] {
  if (count < SMALL_TOWERS.length) return SMALL_TOWERS[count];
  const repeated = Array.from({ length: count - TOP_ZONE_COUNT }, (_, i): Layer => [REPEAT_ZONE[i % REPEAT_ZONE.length]]);
  return [...TOP_ZONE, ...repeated];
}

// 결과는 지붕부터 위 → 아래, 같은 층은 왼쪽 → 오른쪽
export function towerLayout(count: number): Slot[] {
  const layers = layersFor(Math.max(0, Math.floor(count)));
  const heights = layers.map((layer) => Math.max(...layer.map((shape) => shapeSize(shape).h)));
  let y = heights.reduce((sum, height) => sum + height, 0);

  const slots: Slot[] = [{ shape: 'roof', position: [0, y, 0], rotation: [0, 0, 0] }];
  layers.forEach((layer, i) => {
    y -= heights[i];
    layer.forEach((shape, side) => {
      const offset = layer.length === 2 ? (PAIR_X[shape] ?? shapeSize(shape).w / 2) : 0;
      slots.push({ shape, position: [side === 0 ? -offset || 0 : offset, y, 0], rotation: [0, 0, 0] });
    });
  });
  return slots;
}

export function towerHeight(slots: Slot[]) {
  return Math.max(...slots.map((slot) => slot.position[1] + shapeSize(slot.shape).h));
}
