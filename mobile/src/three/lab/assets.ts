// GLB 에서 형태만 꺼내고 텍스처는 따로 읽는다. 재질은 GridScene 이 만든다 (GLB 재질은 안 씀)
/* eslint-disable @typescript-eslint/no-require-imports -- 에셋 파일은 require 로 불러야 Metro 가 묶는다 */
import { Asset } from 'expo-asset';

import { GLTFLoader, THREE } from '../r3f';
import type { Shape } from '../layouts/tower';

const PAINTED: Record<Shape, number> = {
  roof: require('../../../assets/three/models/roof.glb'),
  block: require('../../../assets/three/models/painted-block.glb'),
  pillar: require('../../../assets/three/models/painted-pillar.glb'),
  beam: require('../../../assets/three/models/painted-beam.glb'),
  arch: require('../../../assets/three/models/painted-arch.glb'),
};
// roof 는 나무 버전이 없다 (roof 는 경험이 아니라 미완성 상태가 없음)
const WOOD: Partial<Record<Shape, number>> = {
  block: require('../../../assets/three/models/wood-block.glb'),
  pillar: require('../../../assets/three/models/wood-pillar.glb'),
  beam: require('../../../assets/three/models/wood-beam.glb'),
  // TODO(디자인): wood-arch 재수령 — 지금은 painted-arch 와 같은 형태
  arch: require('../../../assets/three/models/wood-arch.glb'),
};
const PAINT_TEXTURE: number = require('../../../assets/three/textures/paint.jpg');
const WOOD_TEXTURE: number = require('../../../assets/three/textures/wood.jpg');

type Geometries = Partial<Record<Shape, THREE.BufferGeometry>>;
export type LabAssets = {
  painted: Geometries;
  wood: Geometries;
  paintMap: THREE.Texture;
  woodMap: THREE.Texture;
};

const uriOf = (module: number) => Asset.fromModule(module).uri;

async function loadGeometry(module: number) {
  const gltf = await new GLTFLoader().loadAsync(uriOf(module));
  let geometry: THREE.BufferGeometry | undefined;
  gltf.scene.traverse((object) => {
    if (object instanceof THREE.Mesh) geometry = object.geometry;
  });
  if (!geometry) throw new Error('GLB 에 메시가 없음');
  return geometry;
}

async function loadGeometries(modules: Partial<Record<Shape, number>>): Promise<Geometries> {
  const entries = Object.entries(modules) as [Shape, number][];
  return Object.fromEntries(
    await Promise.all(entries.map(async ([shape, module]) => [shape, await loadGeometry(module)])),
  );
}

async function loadTexture(module: number) {
  const texture = await new THREE.TextureLoader().loadAsync(uriOf(module));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  // glTF 의 UV 는 위가 0
  texture.flipY = false;
  texture.anisotropy = 4;
  return texture;
}

export async function loadLabAssets(): Promise<LabAssets> {
  const [painted, wood, paintMap, woodMap] = await Promise.all([
    loadGeometries(PAINTED),
    loadGeometries(WOOD),
    loadTexture(PAINT_TEXTURE),
    loadTexture(WOOD_TEXTURE),
  ]);
  return { painted, wood, paintMap, woodMap };
}
