// 3D 실험실에서만 쓰는 상수. 앱에도 쓰는 값은 ../tuning.ts
import type { Shape } from '../layouts/tower';
import type { Tuning } from '../tuning';

export * from '../tuning';

export const SHAPES: readonly Shape[] = ['roof', 'block', 'pillar', 'beam', 'arch'];

// TODO(디자인): D-16 무광 확정. 광택은 비교용으로만 남긴다
export const DEFAULT_GLOSSY = false;

export const TUNING_CONTROLS: { key: keyof Tuning; label: string; step: number; min: number; max: number }[] = [
  { key: 'paintMean', label: '페인트 밝기 (PAINT_MEAN)', step: 0.01, min: 0.6, max: 1 },
  { key: 'hemi', label: '환경광 (Hemisphere)', step: 0.1, min: 0, max: 5 },
  { key: 'key', label: '주광 (Directional)', step: 0.1, min: 0, max: 6 },
  { key: 'fill', label: '보조광 (Directional)', step: 0.1, min: 0, max: 3 },
];

export type ViewAngle = 'front' | 'angled';
// 카메라 방향. 정면도 SPEC 4.3 처럼 조금 위에서 본다 (거리 × 0.14)
export const VIEW_DIRECTION: Record<ViewAngle, [number, number, number]> = {
  front: [0, 0.14, 1],
  angled: [-0.45, 0.4, 1],
};

export const GRID = { columnGap: 5.7, rowGap: 3, width: 30.5, height: 16.5 } as const;

// 색을 재는 자리: 모양별 정면의 평평한 곳 (블록 기준 좌표, 바닥 중앙이 0). 절반 폭·절반 높이
export const FRONT_PATCH: Record<Shape, { y: number; z: number; halfW: number; halfH: number }> = {
  roof: { y: 0.55, z: 1, halfW: 0.4, halfH: 0.25 },
  block: { y: 1, z: 1, halfW: 0.5, halfH: 0.5 },
  pillar: { y: 1, z: 0.8, halfW: 0.15, halfH: 0.5 },
  beam: { y: 0.6, z: 1, halfW: 1.2, halfH: 0.3 },
  arch: { y: 1.5, z: 1, halfW: 1.2, halfH: 0.25 },
};

// 탑 장면. 카메라 방식은 SPEC 4.3 (FOV 30°, 탑이 화면 높이의 60%, 높이 = 거리 × 0.14)
export const TOWER_CAMERA = { fov: 30, fill: 0.6, margin: 1.4, minWidth: 4.4, rise: 0.14 } as const;
export const MAX_COUNT = 15;
