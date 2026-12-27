// 5종 모양 × (페인트 4색 + 나무) 격자. 캔버스 안쪽만 — 글자·색칩·버튼은 index.tsx
/* eslint-disable react/no-unknown-property -- <mesh> 같은 3D 태그의 속성을 HTML 속성으로 오해한다 */
import { useEffect, useMemo, useRef } from 'react';

import { THREE, useFrame, useThree } from '../r3f';
import type { LabAssets } from './assets';
import { srgbToLinear, type Rgb } from './color';
import {
  BACKGROUND, BAKED_PAINT_MEAN, FRONT_PATCH, GRID, LIGHTS, PAINT_COLORS, ROUGHNESS, SHAPES, VIEW_DIRECTION,
  type Shape, type Tuning, type ViewAngle,
} from './constants';

export type Cell = { key: string; shape: Shape; row: number; column: number };
// x·y 는 블록 바닥 중앙의 화면 위치(px), scale 은 길이 1 의 px, measured 는 정면 평균색
export type CellReading = { x: number; y: number; measured: Rgb };
export type Reading = { cells: Record<string, CellReading>; scale: number };
export type Stats = { calls: number; triangles: number; fps: number };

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

const VERTEX = 'varying float vY; void main() { vY = uv.y; gl_Position = vec4(position.xy, 1.0, 1.0); }';
const FRAGMENT = 'uniform vec3 top; uniform vec3 bottom; varying float vY; void main() { gl_FragColor = vec4(mix(bottom, top, vY), 1.0); }';

// 화면 전체 세로 그라데이션 (SPEC 4.2). HEX 값을 그대로 쓰므로 색 공간 변환을 하지 않는다
function Background() {
  const uniforms = useMemo(() => {
    const raw = (hex: string) => {
      const color = new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
      return { value: new THREE.Vector3(color.r, color.g, color.b) };
    };
    return { top: raw(BACKGROUND.top), bottom: raw(BACKGROUND.bottom) };
  }, []);
  return (
    <mesh frustumCulled={false} renderOrder={-1} raycast={() => null}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial vertexShader={VERTEX} fragmentShader={FRAGMENT} uniforms={uniforms} depthTest={false} depthWrite={false} />
    </mesh>
  );
}

type Props = {
  assets: LabAssets;
  tuning: Tuning;
  glossy: boolean;
  view: ViewAngle;
  onReading: (reading: Reading) => void;
  onStats: (stats: Stats) => void;
};

export function GridScene({ assets, tuning, glossy, view, onReading, onStats }: Props) {
  const { gl, scene, camera, size } = useThree();
  const needsReading = useRef(true);
  const fps = useRef({ frames: 0, since: 0 });

  const paints = useMemo(
    // Lambert = 표면 반사가 없는 무광. 반사가 있으면 색 위에 흰빛이 섞여 HEX 보다 뿌옇다
    () => PAINT_COLORS.map(() => glossy
      ? new THREE.MeshStandardMaterial({ map: assets.paintMap, roughness: ROUGHNESS.paint, metalness: 0 })
      : new THREE.MeshLambertMaterial({ map: assets.paintMap })),
    [assets, glossy],
  );
  const wood = useMemo(
    () => new THREE.MeshStandardMaterial({ map: assets.woodMap, roughness: ROUGHNESS.wood, metalness: 0 }),
    [assets],
  );
  useEffect(() => () => [...paints, wood].forEach((material) => material.dispose()), [paints, wood]);

  useEffect(() => {
    // 텍스처를 다시 굽지 않고 PAINT_MEAN 을 바꾼 것처럼 보이게 색에 배율을 곱한다 (근사치)
    const gain = srgbToLinear(tuning.paintMean) / srgbToLinear(BAKED_PAINT_MEAN);
    paints.forEach((material, i) => material.color.set(PAINT_COLORS[i].hex).multiplyScalar(gain));
    needsReading.current = true;
  }, [paints, tuning]);

  useEffect(() => {
    aimCamera(camera, view, size);
    needsReading.current = true;
  }, [camera, size, view]);

  // 우선순위 1 = 직접 그린다. 그린 직후라야 화면 픽셀을 읽을 수 있다
  useFrame(({ clock }) => {
    gl.render(scene, camera);

    const counter = fps.current;
    counter.frames += 1;
    const elapsed = clock.elapsedTime - counter.since;
    if (elapsed >= 1) {
      onStats({ calls: gl.info.render.calls, triangles: gl.info.render.triangles, fps: Math.round(counter.frames / elapsed) });
      fps.current = { frames: 0, since: clock.elapsedTime };
    }

    if (!needsReading.current) return;
    needsReading.current = false;
    onReading(readCells(gl, camera, size, view));
  }, 1);

  return (
    <>
      <Background />
      <hemisphereLight args={[LIGHTS.hemiSky, LIGHTS.hemiGround]} intensity={tuning.hemi} />
      <directionalLight position={[...LIGHTS.keyPosition]} intensity={tuning.key} />
      <directionalLight position={[...LIGHTS.fillPosition]} color={LIGHTS.fillColor} intensity={tuning.fill} />
      {CELLS.map((cell) => {
        const isWood = cell.row === WOOD_ROW;
        const geometry = (isWood ? assets.wood : assets.painted)[cell.shape];
        if (!geometry) return null;
        return <mesh key={cell.key} geometry={geometry} material={isWood ? wood : paints[cell.row]} position={cellPosition(cell, view)} />;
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
