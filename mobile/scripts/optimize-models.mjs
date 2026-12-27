// 디자이너 원본 GLB(assets/three/raw/) → 앱용 형태(models/) + 공유 텍스처(textures/) + models/manifest.json
// 실행: cd mobile && node scripts/optimize-models.mjs   (원본을 다시 받으면 raw/ 를 바꾸고 다시 실행)
// GLB 에 남는 재질은 참고용이다. 앱은 형태만 꺼내 쓰고 재질은 코드가 만든다
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { NodeIO, getBounds } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { clearNodeTransform, prune, transformMesh } from '@gltf-transform/functions';
import sharp from 'sharp';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/three');
const RAW = path.join(ROOT, 'raw');
const MODELS = path.join(ROOT, 'models');
const TEXTURES = path.join(ROOT, 'textures');

const JPEG_QUALITY = 85;
// 페인트 텍스처의 목표 평균 밝기 (sRGB 0~1). 코드에서 색을 곱하므로 흰색에 가까워야 HEX 가 덜 어두워진다
const PAINT_MEAN = 0.93;

const TEXTURE_JOBS = {
  paint: { source: 'painted-block.glb', width: 1024, height: 512, mean: PAINT_MEAN },
  wood: { source: 'wood-block.glb', width: 1024, height: 1024 },
};

// 앱 쪽 방향 규칙: 가로(긴 쪽) = x, 위 = +y, 정면 = +z
// 원본은 beam·arch·roof 의 긴 쪽이 z 라서 Y축으로 90° 돌린다 (block·pillar 는 정사각이라 그대로)
const TURN_SHAPES = new Set(['beam', 'arch', 'roof']);
const TURN_Y_90 = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1];

// 나뭇결이 긴 쪽(x)을 따라가게 UV 를 90° 돌리는 나무 블록. 텍스처 한 장은 그대로 같이 쓴다
// TODO(디자인): D-17 결 방향 확인
const TURN_GRAIN_SHAPES = new Set(['beam', 'arch']);

// TODO(디자인): D-18 roof 경사면의 질감이 길게 늘어남 — 원본 UV 문제라 재수령 전까지 그대로 둔다
const MODEL_JOBS = [
  { shape: 'roof', finish: 'paint', name: 'roof' },
  { shape: 'block', finish: 'paint', name: 'painted-block' },
  { shape: 'pillar', finish: 'paint', name: 'painted-pillar' },
  { shape: 'beam', finish: 'paint', name: 'painted-beam' },
  { shape: 'arch', finish: 'paint', name: 'painted-arch' },
  { shape: 'block', finish: 'wood', name: 'wood-block' },
  { shape: 'pillar', finish: 'wood', name: 'wood-pillar' },
  { shape: 'beam', finish: 'wood', name: 'wood-beam' },
  // TODO(디자인): wood-arch 재수령 — 받은 파일에 탑 전체(메시 11개)가 들어 있어 painted-arch 형태를 쓴다. 다시 받으면 source 줄만 지운다
  { shape: 'arch', finish: 'wood', name: 'wood-arch', source: 'painted-arch.glb' },
];

const io = new NodeIO().registerExtensions([EXTTextureWebP]);
const round = (n) => Math.round(n * 10000) / 10000;

function triangleCount(mesh) {
  return mesh.listPrimitives().reduce((sum, prim) => {
    const count = (prim.getIndices() ?? prim.getAttribute('POSITION')).getCount();
    return sum + count / 3;
  }, 0);
}

function turnUv(mesh) {
  for (const prim of mesh.listPrimitives()) {
    const uv = prim.getAttribute('TEXCOORD_0');
    for (let i = 0; i < uv.getCount(); i++) {
      const [u, v] = uv.getElement(i, []);
      uv.setElement(i, [v, 1 - u]);
    }
  }
}

async function buildModel({ shape, finish, name, source = `${name}.glb` }) {
  const doc = await io.read(path.join(RAW, source));
  const root = doc.getRoot();
  const nodes = root.listNodes().filter((node) => node.getMesh());
  if (nodes.length !== 1 || root.listMeshes().length !== 1) {
    throw new Error(`${source}: 메시가 ${nodes.length}개 — 블록 하나만 내보낸 파일이어야 한다`);
  }
  const [node] = nodes;
  const mesh = node.getMesh();

  // 노드의 이동·회전·스케일을 형태에 적용하고, 정면을 +z 로 맞춘 뒤, 기준점을 바닥 중앙으로
  clearNodeTransform(node);
  if (TURN_SHAPES.has(shape)) transformMesh(mesh, TURN_Y_90);
  const before = getBounds(node);
  const offset = [
    -(before.min[0] + before.max[0]) / 2,
    -before.min[1],
    -(before.min[2] + before.max[2]) / 2,
  ];
  transformMesh(mesh, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...offset, 1]);

  for (const material of root.listMaterials()) {
    material
      .setName(finish)
      .setBaseColorTexture(null)
      .setNormalTexture(null)
      .setMetallicFactor(0);
  }
  node.setName(name);
  mesh.setName(name);
  // UV 는 텍스처를 빼면 "안 쓰는 값"으로 지워지므로 keepAttributes 로 남긴다
  await doc.transform(prune({ keepAttributes: true }));
  for (const extension of root.listExtensionsUsed()) extension.dispose();

  if (mesh.listPrimitives().some((prim) => !prim.getAttribute('TEXCOORD_0'))) {
    throw new Error(`${source}: UV 가 없음`);
  }

  if (finish === 'wood' && TURN_GRAIN_SHAPES.has(shape)) turnUv(mesh);

  const { min, max } = getBounds(node);
  if (max[0] - min[0] < max[2] - min[2] - 1e-4) {
    throw new Error(`${source}: 긴 쪽이 z — TURN_SHAPES 를 확인할 것 (가로 = x 규칙)`);
  }
  const glb = await io.writeBinary(doc);
  await writeFile(path.join(MODELS, `${name}.glb`), glb);
  return {
    name,
    bytes: glb.byteLength,
    entry: {
      file: `${name}.glb`,
      shape,
      finish,
      size: { w: round(max[0] - min[0]), h: round(max[1] - min[1]), d: round(max[2] - min[2]) },
      triangles: triangleCount(mesh),
      texture: `${finish}.jpg`,
    },
  };
}

async function buildTexture(name, { source, width, height, mean }) {
  const doc = await io.read(path.join(RAW, source));
  const images = doc.getRoot().listTextures();
  const hashes = new Set(images.map((t) => createHash('sha1').update(t.getImage()).digest('hex')));
  if (hashes.size !== 1) throw new Error(`${source}: 텍스처가 ${hashes.size}종 — 어느 것을 쓸지 정해야 한다`);

  let image = sharp(images[0].getImage()).removeAlpha().resize(width, height, { fit: 'fill' });
  let clipped = 0;
  if (mean !== undefined) {
    // 무채색으로 만든 뒤 전체를 같은 양만큼 밝힌다 (곱하지 않으므로 질감의 명암 차이가 그대로 남는다)
    const { data } = await image.greyscale().raw().toBuffer({ resolveWithObject: true });
    const channels = data.length / (width * height);
    const grey = Buffer.alloc(width * height);
    let sum = 0;
    for (let i = 0; i < grey.length; i++) sum += data[i * channels];
    const shift = mean * 255 - sum / grey.length;
    for (let i = 0; i < grey.length; i++) {
      const value = Math.round(data[i * channels] + shift);
      if (value > 255) clipped++;
      grey[i] = Math.min(255, Math.max(0, value));
    }
    image = sharp(grey, { raw: { width, height, channels: 1 } }).toColourspace('srgb');
  }
  const jpg = await image.jpeg({ quality: JPEG_QUALITY }).toBuffer();
  await writeFile(path.join(TEXTURES, `${name}.jpg`), jpg);

  const { channels } = await sharp(jpg).stats();
  return {
    name: `${name}.jpg`,
    bytes: jpg.byteLength,
    // RGBA 4바이트 + 밉맵 1/3
    gpuBytes: (width * height * 4 * 4) / 3,
    clippedPercent: round((clipped / (width * height)) * 100),
    meanRgb: channels.map((c) => round(c.mean / 255)),
    entry: { file: `${name}.jpg`, width, height },
  };
}

await mkdir(MODELS, { recursive: true });
await mkdir(TEXTURES, { recursive: true });

const textures = [];
for (const [name, job] of Object.entries(TEXTURE_JOBS)) textures.push(await buildTexture(name, job));
const models = [];
for (const job of MODEL_JOBS) models.push(await buildModel(job));

const manifest = {
  // size: w = x(정면에서 보이는 가로), h = y, d = z(깊이). 정면은 +z. 기준점은 바닥 중앙 (x·z 는 -절반~+절반, y 는 0~h)
  origin: 'bottom-center',
  front: '+z',
  models: Object.fromEntries(models.map((m) => [m.name, m.entry])),
  textures: Object.fromEntries(textures.map((t) => [t.name, t.entry])),
};
await writeFile(path.join(MODELS, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

const kb = (bytes) => `${(bytes / 1024).toFixed(1)}KB`;
console.table(models.map((m) => ({ name: m.name, triangles: m.entry.triangles, ...m.entry.size, size: kb(m.bytes) })));
console.table(
  textures.map((t) => ({
    name: t.name, px: `${t.entry.width}x${t.entry.height}`, size: kb(t.bytes), gpu: kb(t.gpuBytes),
    mean: t.meanRgb.join(' '), 'clipped%': t.clippedPercent,
  })),
);
const total = (list, key) => list.reduce((sum, item) => sum + item[key], 0);
console.log(`합계: 내려받기 ${kb(total(models, 'bytes') + total(textures, 'bytes'))}, GPU 텍스처 ${kb(total(textures, 'gpuBytes'))}`);
