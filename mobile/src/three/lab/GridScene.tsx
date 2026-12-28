// 5종 모양 × (페인트 4색 + 나무) 격자. 캔버스 안쪽만 — 글자·색칩·버튼은 index.tsx
/* eslint-disable react/no-unknown-property -- <mesh> 같은 3D 태그의 속성을 HTML 속성으로 오해한다 */
import { useEffect, useRef } from 'react';

import { THREE, useFrame, useThree } from '../r3f';
import type { BlockAssets } from '../assets';
import type { Shape } from '../layouts/tower';
import { PAINT_COLORS } from '../theme';
import type { Rgb } from './color';
import { FRONT_PATCH, GRID, SHAPES, VIEW_DIRECTION, type Tuning, type ViewAngle } from './constants';
import { Background, Lights, useBlockMaterials, useStats, type Stats } from './parts';

export type Cell = { key: string; shape: Shape; row: number; column: number };
// x·y 는 블록 바닥 중앙의 화면 위치(px), scale 은 길이 1 의 px, measured 는 정면 평균색
export type CellReading = { x: number; y: number; measured: Rgb };
export type Reading = { cells: Record<string, CellReading>; scale: number };

export const WOOD_ROW = PAINT_COLORS.length;
export const CELLS: Cell[] = Array.from({ length: WOOD_ROW + 1 }, (_, row) =>
  SHAPES.map((shape, column) => ({ key: `${row}-${shape}`, shape, row, column })),
).flat();

// 칸은 화면에 나란한 평면에 놓는다 — 비스듬히 봐도 격자가 기울거나 겹치지 않는다 (블록·조명 방향은 그대로)
function cellPosition({ row, column }: Cell, view: ViewAngle): [number, number, number] {
  const toCamera = new THREE.Vector3(...VIEW_DIRECTION[view]).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(toCamera).normalize();
  const up = toCamera.clone().cross(right);
  return new THREE.Vector3()
    .addScaledVector(right, (column - (SHAPES.length - 1) / 2) * GRID.columnGap)
    .addScaledVector(up, (WOOD_ROW / 2 - row) * GRID.rowGap - 1)
    .toArray();
}

type Props = {
  assets: BlockAssets;
  tuning: Tuning;
  glossy: boolean;
  view: ViewAngle;
  onReading: (reading: Reading) => void;
  onStats: (stats: Stats) => void;
};

export function GridScene({ assets, tuning, glossy, view, onReading, onStats }: Props) {
  const { gl, scene, camera, size } = useThree();
  const needsReading = useRef(true);
  const countFrame = useStats(onStats);

  const { paints, wood } = useBlockMaterials(assets, tuning, glossy);
  useEffect(() => {
    needsReading.current = true;
  }, [paints, tuning]);

  useEffect(() => {
    aimCamera(camera, view, size);
    needsReading.current = true;
  }, [camera, size, view]);

  // 우선순위 1 = 직접 그린다. 그린 직후라야 화면 픽셀을 읽을 수 있다
  useFrame(({ clock }) => {
    gl.render(scene, camera);

    countFrame(clock.elapsedTime);

    if (!needsReading.current) return;
    needsReading.current = false;
    onReading(readCells(gl, camera, size, view));
  }, 1);

  return (
    <>
      <Background />
      <Lights tuning={tuning} />
      {CELLS.map((cell) => {
        const isWood = cell.row === WOOD_ROW;
        const geometry = (isWood ? assets.wood : assets.painted)[cell.shape];
        if (!geometry) return null;
        return <mesh key={cell.key} geometry={geometry} material={isWood ? wood : paints[PAINT_COLORS[cell.row].name]} position={cellPosition(cell, view)} />;
      })}
    </>
  );
}

// 격자의 모든 칸을 같은 각도로 보려고 원근 없는 카메라를 쓴다
function aimCamera(camera: THREE.Camera, view: ViewAngle, size: { width: number; height: number }) {
  if (!(camera instanceof THREE.OrthographicCamera)) return;
  camera.position.set(...VIEW_DIRECTION[view]).setLength(60);
  camera.lookAt(0, 0, 0);
  camera.zoom = Math.min(size.width / GRID.width, size.height / GRID.height);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function readCells(gl: THREE.WebGLRenderer, camera: THREE.Camera, size: { width: number; height: number }, view: ViewAngle): Reading {
  const scale = camera instanceof THREE.OrthographicCamera ? camera.zoom : 1;
  const ratio = gl.getPixelRatio();
  const context = gl.getContext();
  const project = (x: number, y: number, z: number) => {
    const point = new THREE.Vector3(x, y, z).project(camera);
    return { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height };
  };

  const cells: Record<string, CellReading> = {};
  for (const cell of CELLS) {
    const [x, y, z] = cellPosition(cell, view);
    const patch = FRONT_PATCH[cell.shape];
    const center = project(x, y + patch.y, z + patch.z);
    // 비스듬히 볼 때 옆면이 섞이지 않게 조금 작게 잰다
    const w = Math.max(1, Math.floor(patch.halfW * 1.6 * scale * ratio));
    const h = Math.max(1, Math.floor(patch.halfH * 1.6 * scale * ratio));
    const pixels = new Uint8Array(w * h * 4);
    context.readPixels(
      Math.round(center.x * ratio - w / 2),
      Math.round((size.height - center.y) * ratio - h / 2),
      w, h, context.RGBA, context.UNSIGNED_BYTE, pixels,
    );
    const sum: Rgb = [0, 0, 0];
    for (let i = 0; i < pixels.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += pixels[i + c];
    const base = project(x, y, z + patch.z);
    cells[cell.key] = { x: base.x, y: base.y, measured: sum.map((v) => v / (w * h)) as Rgb };
  }
  return { cells, scale };
}
