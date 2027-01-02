// 경험 → 블록: 배치(layouts/)가 정한 칸에 색·완성 여부를 붙인다 (SPEC 3장)
import type { Slot } from './layouts/tower';
import { PAINT_COLORS, ROOF_COLOR, type PaintColor } from './theme';

export type BlockInput = {
  id: string;
  title: string;
  genre: string;
  // TODO(디자인): D-10 완성/미완성이 데이터에서 무엇인지
  done: boolean;
  // 색을 직접 정할 때만 (시안 재현용). 없으면 아래 임시 규칙
  color?: PaintColor;
};

// id 가 null 이면 지붕 — 경험이 아니다. wood 는 나무 텍스처 그대로라 color 가 없다
export type PlacedBlock = Slot & { id: string | null } & (
  | { finish: 'paint'; color: PaintColor }
  | { finish: 'wood'; color: null }
);

// TODO(디자인): D-12 경험 → 색 매핑. 임시로 오래된 것부터 순서대로 돌린다 (새 경험이 생겨도 기존 블록 색이 안 바뀌게)
function temporaryColor(orderFromOldest: number): PaintColor {
  return PAINT_COLORS[orderFromOldest % PAINT_COLORS.length].name;
}

// inputs 는 최신 → 오래된 순. 위 칸부터 채운다. 지붕은 언제나 빨강 페인트
export function assignBlocks(inputs: BlockInput[], slots: Slot[]): PlacedBlock[] {
  const places = slots.filter((slot) => slot.shape !== 'roof').length;
  if (places !== inputs.length) throw new Error(`칸 ${places}개에 경험 ${inputs.length}개 — 같은 개수로 배치해야 한다`);

  let next = 0;
  return slots.map((slot): PlacedBlock => {
    if (slot.shape === 'roof') return { ...slot, id: null, finish: 'paint', color: ROOF_COLOR };
    const index = next++;
    const input = inputs[index];
    if (!input.done) return { ...slot, id: input.id, finish: 'wood', color: null };
    return { ...slot, id: input.id, finish: 'paint', color: input.color ?? temporaryColor(inputs.length - 1 - index) };
  });
}
