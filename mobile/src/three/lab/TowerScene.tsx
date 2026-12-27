// L2 탑 정적 배치. 애니메이션·선택·인스턴싱은 L3
/* eslint-disable react/no-unknown-property -- <mesh> 같은 3D 태그의 속성을 HTML 속성으로 오해한다 */
import { useEffect, useMemo } from 'react';

import type { PlacedBlock } from '../display';
import { towerHeight } from '../layouts/tower';
import { THREE, useFrame, useThree } from '../r3f';
import type { LabAssets } from './assets';
import { SHADOW, TOWER_CAMERA, type Tuning } from './constants';
import { Background, Lights, useBlockMaterials, useStats, type Stats } from './parts';

type Props = { assets: LabAssets; blocks: PlacedBlock[]; tuning: Tuning; glossy: boolean; onStats: (stats: Stats) => void };

export function TowerScene({ assets, blocks, tuning, glossy, onStats }: Props) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const { paints, wood } = useBlockMaterials(assets, tuning, glossy);
  const countFrame = useStats(onStats);
  const height = towerHeight(blocks);

  useEffect(() => aimAtTower(camera, height, size.width / size.height), [camera, height, size]);
  useFrame(({ clock }) => countFrame(clock.elapsedTime));

  return (
    <>
      <Background />
      <Lights tuning={tuning} />
      <BlobShadow />
      {blocks.map((block, i) => {
        const geometry = (block.finish === 'wood' ? assets.wood : assets.painted)[block.shape];
        if (!geometry) return null;
        return (
          <mesh
            key={block.id ?? `roof-${i}`}
            geometry={geometry}
            material={block.finish === 'wood' ? wood : paints[block.color]}
            position={block.position}
            rotation={block.rotation}
          />
        );
      })}
    </>
  );
}

// 정면 고정. 탑 전체가 화면에 들어오는 거리 (SPEC 4.3 fitDist)
function aimAtTower(camera: THREE.Camera, height: number, aspect: number) {
  if (!(camera instanceof THREE.PerspectiveCamera)) return;
  const { fov, fill, margin, minWidth, rise } = TOWER_CAMERA;
  const half = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const distance = Math.max((height + margin) / fill, minWidth / fill / aspect) / (2 * half);
  camera.fov = fov;
  camera.position.set(0, height / 2 + distance * rise, distance);
  camera.lookAt(0, height / 2, 0);
  camera.updateProjectionMatrix();
}

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAGMENT = `uniform vec3 color; uniform float opacity; varying vec2 vUv;
void main() { float edge = 1.0 - smoothstep(0.35, 1.0, length(vUv - 0.5) * 2.0); gl_FragColor = vec4(color, edge * opacity); }`;

// 실시간 그림자 대신 바닥에 깐 흐린 타원 (SPEC 4.2)
function BlobShadow() {
  const uniforms = useMemo(() => {
    const color = new THREE.Color().setStyle(SHADOW.color, THREE.LinearSRGBColorSpace);
    return { color: { value: color }, opacity: { value: SHADOW.opacity } };
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[SHADOW.width, SHADOW.depth, 1]} raycast={() => null}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial vertexShader={VERTEX} fragmentShader={FRAGMENT} uniforms={uniforms} transparent depthWrite={false} />
    </mesh>
  );
}
