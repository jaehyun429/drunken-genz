// 블록을 (모양 × 완성 여부) 마다 InstancedMesh 하나로 그린다 — 경험이 늘어도 draw call 은 그대로 (SPEC 5장)
import type { BlockAssets } from './assets';
import type { Piece, TowerMotion } from './motion';
import { THREE } from './r3f';
import { PAINT_COLORS } from './theme';
import { ROUGHNESS } from './tuning';

type Batch = { mesh: THREE.InstancedMesh; pieces: Piece[] };

export function createTowerMeshes(assets: BlockAssets) {
  const group = new THREE.Group();
  const paint = new THREE.MeshLambertMaterial({ map: assets.paintMap });
  const wood = new THREE.MeshStandardMaterial({ map: assets.woodMap, roughness: ROUGHNESS.wood, metalness: 0 });
  const hex = Object.fromEntries(PAINT_COLORS.map((color) => [color.name, color.hex]));
  const place = new THREE.Object3D();
  const raycaster = new THREE.Raycaster();
  let batches: Batch[] = [];

  const clear = () => {
    for (const { mesh } of batches) {
      group.remove(mesh);
      mesh.dispose();
    }
    batches = [];
  };

  return {
    group,
    rebuild(pieces: Piece[]) {
      clear();
      const sorted = new Map<string, Piece[]>();
      for (const piece of pieces) {
        const key = `${piece.block.finish}-${piece.block.shape}`;
        sorted.set(key, [...(sorted.get(key) ?? []), piece]);
      }
      for (const members of sorted.values()) {
        const { finish, shape } = members[0].block;
        const geometry = (finish === 'wood' ? assets.wood : assets.painted)[shape];
        if (!geometry) continue;
        const mesh = new THREE.InstancedMesh(geometry, finish === 'wood' ? wood : paint, members.length);
        mesh.frustumCulled = false;
        members.forEach(({ block }, i) => {
          if (block.finish === 'paint') mesh.setColorAt(i, new THREE.Color(hex[block.color]));
        });
        batches.push({ mesh, pieces: members });
        group.add(mesh);
      }
    },
    update(motion: TowerMotion) {
      for (const { mesh, pieces } of batches) {
        pieces.forEach((piece, i) => {
          const at = motion.transform(piece);
          place.position.set(at.x, at.y, at.z);
          place.rotation.set(0, at.rotationY, 0);
          place.scale.set(at.scaleXZ, at.scaleY, at.scaleXZ);
          place.updateMatrix();
          mesh.setMatrixAt(i, place.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    // 화면 자리(-1~1)에 있는 경험 id. 지붕·빈 곳은 null
    pick(x: number, y: number, camera: THREE.Camera): string | null {
      raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
      // 움직인 뒤라 예전 범위를 버리고 다시 재게 한다
      for (const { mesh } of batches) mesh.boundingSphere = null;
      const hit = raycaster.intersectObjects(batches.map(({ mesh }) => mesh))[0];
      const batch = hit && batches.find(({ mesh }) => mesh === hit.object);
      return batch && hit.instanceId !== undefined ? batch.pieces[hit.instanceId].block.id : null;
    },
    dispose() {
      clear();
      paint.dispose();
      wood.dispose();
    },
  };
}
export type TowerMeshes = ReturnType<typeof createTowerMeshes>;
