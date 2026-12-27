// 격자·탑 장면이 같이 쓰는 배경·조명·재질·HUD 수치
/* eslint-disable react/no-unknown-property -- <mesh> 같은 3D 태그의 속성을 HTML 속성으로 오해한다 */
import { useCallback, useEffect, useMemo, useRef } from 'react';

import { THREE, useThree } from '../r3f';
import { PAINT_COLORS, type PaintColor } from '../theme';
import type { LabAssets } from './assets';
import { srgbToLinear } from './color';
import { BACKGROUND, BAKED_PAINT_MEAN, LIGHTS, ROUGHNESS, type Tuning } from './constants';

export type Stats = { calls: number; triangles: number; fps: number };

const VERTEX = 'varying float vY; void main() { vY = uv.y; gl_Position = vec4(position.xy, 1.0, 1.0); }';
const FRAGMENT = 'uniform vec3 top; uniform vec3 bottom; varying float vY; void main() { gl_FragColor = vec4(mix(bottom, top, vY), 1.0); }';

// 화면 전체 세로 그라데이션 (SPEC 4.2). HEX 값을 그대로 쓰므로 색 공간 변환을 하지 않는다
export function Background() {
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

export function Lights({ tuning }: { tuning: Tuning }) {
  return (
    <>
      <hemisphereLight args={[LIGHTS.hemiSky, LIGHTS.hemiGround]} intensity={tuning.hemi} />
      <directionalLight position={[...LIGHTS.keyPosition]} intensity={tuning.key} />
      <directionalLight position={[...LIGHTS.fillPosition]} color={LIGHTS.fillColor} intensity={tuning.fill} />
    </>
  );
}

// 같은 색은 재질 하나를 같이 쓴다 (SPEC 4.2)
export function useBlockMaterials(assets: LabAssets, tuning: Tuning, glossy: boolean) {
  const paints = useMemo(() => {
    // Lambert = 표면 반사가 없는 무광. 반사가 있으면 색 위에 흰빛이 섞여 HEX 보다 뿌옇다
    const create = () => glossy
      ? new THREE.MeshStandardMaterial({ map: assets.paintMap, roughness: ROUGHNESS.paint, metalness: 0 })
      : new THREE.MeshLambertMaterial({ map: assets.paintMap });
    return Object.fromEntries(PAINT_COLORS.map(({ name }) => [name, create()])) as Record<PaintColor, ReturnType<typeof create>>;
  }, [assets, glossy]);
  const wood = useMemo(
    () => new THREE.MeshStandardMaterial({ map: assets.woodMap, roughness: ROUGHNESS.wood, metalness: 0 }),
    [assets],
  );
  useEffect(() => () => Object.values(paints).forEach((material) => material.dispose()), [paints]);
  useEffect(() => () => wood.dispose(), [wood]);

  useEffect(() => {
    // 텍스처를 다시 굽지 않고 PAINT_MEAN 을 바꾼 것처럼 보이게 색에 배율을 곱한다 (근사치)
    const gain = srgbToLinear(tuning.paintMean) / srgbToLinear(BAKED_PAINT_MEAN);
    for (const { name, hex } of PAINT_COLORS) paints[name].color.set(hex).multiplyScalar(gain);
  }, [paints, tuning]);

  return { paints, wood };
}

// 프레임마다 부르면 1초에 한 번 HUD 수치를 알려준다
export function useStats(onStats: (stats: Stats) => void) {
  const gl = useThree((state) => state.gl);
  const counter = useRef({ frames: 0, since: 0 });
  return useCallback((now: number) => {
    counter.current.frames += 1;
    const elapsed = now - counter.current.since;
    if (elapsed < 1) return;
    onStats({ calls: gl.info.render.calls, triangles: gl.info.render.triangles, fps: Math.round(counter.current.frames / elapsed) });
    counter.current = { frames: 0, since: now };
  }, [gl, onStats]);
}
