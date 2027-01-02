// 3D 숫자 한 곳 (SPEC 4.2~4.4). 길이는 블록 기준 (block 한 변 = 2)
// 원본 GLB 재질 값 (paint 는 광택을 켰을 때만 쓴다)
export const ROUGHNESS = { paint: 0.76, wood: 0.51 } as const;

// scripts/optimize-models.mjs 의 PAINT_MEAN 과 같은 값 (지금 구워진 paint.jpg 의 평균 밝기)
export const BAKED_PAINT_MEAN = 0.93;

export type Tuning = { paintMean: number; hemi: number; key: number; fill: number };

// 무광 페인트에서 블록 정면이 HEX 에 가장 가까운 값. SPEC 4.2 는 주광 2.2 (v1.2 때 이 값으로 갱신)
export const DEFAULT_TUNING: Tuning = { paintMean: BAKED_PAINT_MEAN, hemi: 1.7, key: 3.2, fill: 0.5 };
// SPEC 4.2 조명 색·방향, 배경
export const LIGHTS = {
  hemiSky: '#ffffff',
  hemiGround: '#a7b2d4',
  keyPosition: [-2.5, 6, 8],
  fillPosition: [4, 2, -3],
  fillColor: '#dfe6ff',
} as const;
export const BACKGROUND = { top: '#F3F5F9', bottom: '#A9BBDF' } as const;

// 바닥 블롭 그림자
export const SHADOW = { color: '#4A5678', opacity: 0.35, width: 6.4, depth: 4.2 } as const;

// 움직임 (SPEC 4.4). 길이 값은 v1.1 블록(가로 1.18)에서 지금 블록(2)으로 1.7배 키웠다
export const MOTION = {
  autoSpeed: 0.5, // rad/s, 한 바퀴 약 12.6초
  stagger: 0.13,
  maxDropSpread: 1.6, // 블록이 많아도 마지막 블록은 이 시간 안에 떨어지기 시작
  fall: 0.48,
  squash: 0.24,
  dropHeight: 12,
  gap: 0.38,
  pop: 0.5,
  dragSpeed: 0.01, // rad/px
  damping: 6, // 자리 이동·벌어짐이 따라가는 빠르기
} as const;

// 길게 누르기 (피그마 ARC-⑤). moveSlop 넘게 움직이면 드래그
export const PRESS = { longMs: 350, moveSlop: 8 } as const;

// 성능 예산 (SPEC 5장) — 개발 HUD 가 비교
export const PERF_BUDGET = { calls: 7, triangles: 20_000, fpsTarget: 60, fpsFloor: 30 } as const;

// GL 컨텍스트가 이 안에 안 생기면 이 기기에선 3D 를 못 띄운다고 보고 리스트로 (12/29 폰 3D). 느린 기기 첫 컴파일을 생각해 넉넉히
export const SCENE_START_TIMEOUT_MS = 10_000;

// 앱 화면 카메라. 자리는 캔버스 위에서부터의 비율 (피그마 ARC-01·02a 에서 잰 값)
// viewHeight: 처음 화면에 담는 높이 = 지붕 + 경험 5개. 더 높은 탑은 위에서부터 보이고 세로로 끌어 내려다본다
export const SCENE_CAMERA = { fov: 30, fill: 0.56, minWidth: 4.4, rise: 0.14, viewHeight: 9, centerAt: 0.56, selectedBottomAt: 0.48, damping: 4 } as const;
