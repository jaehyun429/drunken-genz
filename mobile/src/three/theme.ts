// 3D 색 (SPEC 7장 theme.ts). 디자이너 확정 HEX
export const PAINT_COLORS = [
  { name: 'RED', hex: '#D6684E' },
  { name: 'YELLOW', hex: '#E7B94B' },
  { name: 'GREEN', hex: '#6F956C' },
  { name: 'BLUE', hex: '#6698CA' },
] as const;
export type PaintColor = (typeof PAINT_COLORS)[number]['name'];

export const ROOF_COLOR: PaintColor = 'RED';
