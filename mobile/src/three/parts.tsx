// 배경·조명·바닥 그림자·HUD 수치 — 앱에 쓰는 BlockScene 과 실험실이 같이 쓴다
/* eslint-disable react/no-unknown-property -- <mesh> 같은 3D 태그의 속성을 HTML 속성으로 오해한다 */
import { useCallback, useMemo, useRef } from 'react';

import { THREE, useThree } from './r3f';
import { BACKGROUND, LIGHTS, SHADOW, type Tuning } from './tuning';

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

const BLOB_VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const BLOB_FRAGMENT = `uniform vec3 color; uniform float opacity; varying vec2 vUv;
void main() { float edge = 1.0 - smoothstep(0.35, 1.0, length(vUv - 0.5) * 2.0); gl_FragColor = vec4(color, edge * opacity); }`;

// 실시간 그림자 대신 바닥에 깐 흐린 타원 (SPEC 4.2)
export function BlobShadow() {
  const uniforms = useMemo(() => {
    const color = new THREE.Color().setStyle(SHADOW.color, THREE.LinearSRGBColorSpace);
    return { color: { value: color }, opacity: { value: SHADOW.opacity } };
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[SHADOW.width, SHADOW.depth, 1]} raycast={() => null}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial vertexShader={BLOB_VERTEX} fragmentShader={BLOB_FRAGMENT} uniforms={uniforms} transparent depthWrite={false} />
    </mesh>
  );
}
