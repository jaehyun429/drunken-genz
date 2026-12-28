// 경험 블록 탑 (웹). 천천히 돌다가 블록을 길게 누르면 위아래가 벌어지고 onSelect 를 부른다 (피그마 ARC-01·02a)
// 이동·카드·시트는 앱 화면이 한다
/* eslint-disable react/no-unknown-property -- <primitive> 같은 3D 태그의 속성을 HTML 속성으로 오해한다 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, View, type ViewStyle } from 'react-native';

import { loadBlockAssets, type BlockAssets } from './assets';
import type { BlockSceneProps } from './BlockScene.types';
import { CAMERA_TILT, cameraDistance, cameraYFor } from './camera';
import { assignBlocks } from './display';
import { createTowerGestures, type TowerGestures } from './gestures';
import { towerHeight, towerLayout } from './layouts/tower';
import { createTowerMotion, type TowerMotion } from './motion';
import { Background, BlobShadow, Lights, useStats } from './parts';
import { Canvas, THREE, useFrame, useThree } from './r3f';
import { createTowerMeshes } from './towerMeshes';
import { DEFAULT_TUNING, SCENE_CAMERA } from './tuning';

export const BLOCKS_SUPPORTED: boolean = true;

const FILL: ViewStyle = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 };
// 웹에서 끌 때 페이지가 같이 움직이거나 글자가 선택되지 않게
const NO_BROWSER_GESTURE = { touchAction: 'none', userSelect: 'none', cursor: 'grab' } as unknown as ViewStyle;
const noStats = () => {};

export function BlockScene({ blocks, selectedId, onSelect, active, replayKey = 0, onStats = noStats }: BlockSceneProps) {
  const [assets, setAssets] = useState<BlockAssets | null>(null);
  const [failed, setFailed] = useState(false);
  const [motion] = useState(createTowerMotion);
  const [gestures] = useState(() => createTowerGestures(motion));

  useEffect(() => gestures.setSelection({ selectedId, onSelect }), [gestures, selectedId, onSelect]);
  useEffect(() => () => gestures.cancel(), [gestures]);

  useEffect(() => {
    let alive = true;
    loadBlockAssets().then(
      (loaded) => alive && setAssets(loaded),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={[FILL, NO_BROWSER_GESTURE]} accessibilityLabel={`경험 블록 ${blocks.length}개`} testID="block-scene" {...gestures.panHandlers}>
      <View style={[FILL, { pointerEvents: 'none' }]}>
        <Canvas flat dpr={[1, 2]} camera={{ near: 0.1, far: 300, fov: SCENE_CAMERA.fov }} frameloop={active ? 'always' : 'never'}>
          <Background />
          <Lights tuning={DEFAULT_TUNING} />
          <BlobShadow />
          {assets ? <Tower assets={assets} motion={motion} gestures={gestures} blocks={blocks} selectedId={selectedId} replayKey={replayKey} onStats={onStats} /> : null}
        </Canvas>
      </View>
      {failed ? <Text style={{ textAlign: 'center', marginTop: 200 }}>블록을 불러오지 못했어요</Text> : null}
    </View>
  );
}

type TowerProps = Pick<BlockSceneProps, 'blocks' | 'selectedId'> & {
  assets: BlockAssets;
  motion: TowerMotion;
  gestures: TowerGestures;
  replayKey: number;
  onStats: NonNullable<BlockSceneProps['onStats']>;
};

function Tower({ assets, motion, gestures, blocks, selectedId, replayKey, onStats }: TowerProps) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const meshes = useMemo(() => createTowerMeshes(assets), [assets]);
  const countFrame = useStats(onStats);
  const cameraReady = useRef(false);
  const replayed = useRef(replayKey);
  // 다시 받아 온 목록이 같은 내용이면 메시를 다시 만들지 않는다
  const signature = JSON.stringify(blocks.map(({ id, done, color }) => [id, done, color]));

  useEffect(() => () => meshes.dispose(), [meshes]);
  useEffect(() => {
    const placed = assignBlocks([...blocks].reverse(), towerLayout(blocks.length));
    motion.setBlocks(placed, towerHeight(placed));
    meshes.rebuild(motion.pieces());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- blocks 는 signature 로 비교한다
  }, [motion, meshes, signature]);
  useEffect(() => motion.select(selectedId), [motion, selectedId]);
  useEffect(() => {
    if (replayed.current === replayKey) return;
    replayed.current = replayKey;
    motion.replay();
  }, [motion, replayKey]);
  useEffect(() => {
    gestures.setProbe({
      pick: (x, y) => meshes.pick((x / size.width) * 2 - 1, 1 - (y / size.height) * 2, camera),
      unitsPerPixel: () => (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(SCENE_CAMERA.fov / 2))) / size.height,
    });
    return () => gestures.setProbe(null);
  }, [gestures, meshes, camera, size]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05); // 탭에서 돌아온 직후 건너뛰지 않게
    motion.step(dt);
    meshes.update(motion);
    moveCamera(camera, motion, size.width / size.height, cameraReady.current ? dt : Infinity);
    cameraReady.current = true;
    countFrame(clock.elapsedTime);
  });

  return <primitive object={meshes.group} />;
}

function moveCamera(camera: THREE.Camera, motion: TowerMotion, aspect: number, dt: number) {
  const distance = cameraDistance(motion.viewHeight(), aspect);
  const selected = motion.selected();
  // 선택하면 블록 바닥이 늘 화면의 같은 자리에 온다 → 앱은 카드를 정해진 자리에 놓으면 된다
  const y = selected
    ? cameraYFor(selected.y + selected.lift, 1, SCENE_CAMERA.selectedBottomAt, distance)
    : cameraYFor(motion.viewCenter(), 0, SCENE_CAMERA.centerAt, distance);
  const blend = 1 - Math.exp(-SCENE_CAMERA.damping * dt);
  camera.position.set(0, camera.position.y + (y - camera.position.y) * blend, camera.position.z + (distance - camera.position.z) * blend);
  camera.rotation.set(-CAMERA_TILT, 0, 0);
}
