// L2 탑: 개수 슬라이더 + 프리셋 + 캔버스
import { useMemo, useState } from 'react';
import { Button, Text, View } from 'react-native';

import { assignBlocks } from '../display';
import { towerLayout } from '../layouts/tower';
import { Canvas } from '../r3f';
import type { BlockAssets } from '../assets';
import { MAX_COUNT, type Tuning } from './constants';
import type { Stats } from './parts';
import { presetInputs, TOWER_PRESETS, type TowerPreset } from './presets';
import { TowerScene } from './TowerScene';

type Props = { assets: BlockAssets; tuning: Tuning; glossy: boolean; onStats: (stats: Stats) => void };

export function TowerPanel({ assets, tuning, glossy, onStats }: Props) {
  const [count, setCount] = useState(5);
  const [preset, setPreset] = useState<TowerPreset>('mockup');
  const blocks = useMemo(() => assignBlocks(presetInputs(preset, count), towerLayout(count)), [preset, count]);

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <Text testID="tower-count">경험 {count}개</Text>
        {/* 웹 전용 화면이라 브라우저 슬라이더를 그대로 쓴다 */}
        <input
          type="range" aria-label="경험 개수" min={0} max={MAX_COUNT} step={1} value={count} style={{ width: 320 }}
          onChange={(event) => setCount(Number(event.target.value))}
        />
        {TOWER_PRESETS.map(({ key, label }) => (
          <Button key={key} title={label} disabled={key === preset} onPress={() => setPreset(key)} />
        ))}
      </View>
      <View testID="tower-canvas" style={{ width: '100%', height: 760 }}>
        <Canvas flat dpr={[1, 2]} camera={{ near: 0.1, far: 300 }}>
          <TowerScene assets={assets} blocks={blocks} tuning={tuning} glossy={glossy} onStats={onStats} />
        </Canvas>
      </View>
    </View>
  );
}
