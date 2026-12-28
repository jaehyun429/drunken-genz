// 실험실 재질: 조절값·광택을 바꿔 볼 수 있다. 앱에 쓰는 재질은 ../towerMeshes.ts
import { useEffect, useMemo } from 'react';

import type { BlockAssets } from '../assets';
import { THREE } from '../r3f';
import { PAINT_COLORS, type PaintColor } from '../theme';
import { srgbToLinear } from './color';
import { BAKED_PAINT_MEAN, ROUGHNESS, type Tuning } from './constants';

export { Background, BlobShadow, Lights, useStats, type Stats } from '../parts';

// 같은 색은 재질 하나를 같이 쓴다 (SPEC 4.2)
export function useBlockMaterials(assets: BlockAssets, tuning: Tuning, glossy: boolean) {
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
