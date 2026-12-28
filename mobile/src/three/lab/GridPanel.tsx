// L1 색 비교 격자: 캔버스 + 그 위의 2D 색칩
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Canvas } from '../r3f';
import { PAINT_COLORS } from '../theme';
import type { BlockAssets } from '../assets';
import { deltaE, hexToRgb, rgbToHex } from './color';
import { GRID, type Tuning, type ViewAngle } from './constants';
import { CELLS, GridScene, WOOD_ROW, type Reading } from './GridScene';
import type { Stats } from './parts';

// 색칩: 블록 바로 오른쪽 아래. 모양별 절반 폭
const HALF_WIDTH = { roof: 1.41, block: 1, pillar: 0.8, beam: 2, arch: 2 } as const;

type Props = { assets: BlockAssets; tuning: Tuning; glossy: boolean; view: ViewAngle; onStats: (stats: Stats) => void };

export function GridPanel({ assets, tuning, glossy, view, onStats }: Props) {
  const [reading, setReading] = useState<Reading | null>(null);
  const errors = reading
    ? CELLS.filter((cell) => cell.row !== WOOD_ROW).map((cell) =>
        deltaE(reading.cells[cell.key].measured, hexToRgb(PAINT_COLORS[cell.row].hex)))
    : [];
  const averageError = errors.length ? errors.reduce((a, b) => a + b, 0) / errors.length : null;

  return (
    <View style={{ gap: 8 }}>
      <Text testID="color-error">정면과 HEX 의 평균 차이 ΔE {averageError?.toFixed(1) ?? '-'} (0 = 같음, 약 2 = 겨우 구분)</Text>
      <View style={{ width: '100%', aspectRatio: GRID.width / GRID.height, overflow: 'hidden' }}>
        <Canvas flat orthographic dpr={[1, 2]} camera={{ near: 0.1, far: 200 }}>
          <GridScene assets={assets} tuning={tuning} glossy={glossy} view={view} onReading={setReading} onStats={onStats} />
        </Canvas>
        {reading ? CELLS.map((cell) => {
          const { x, y, measured } = reading.cells[cell.key];
          const { scale } = reading;
          const paint = cell.row === WOOD_ROW ? null : PAINT_COLORS[cell.row];
          const empty = !paint && cell.shape === 'roof';
          return (
            <View
              key={cell.key}
              pointerEvents="none"
              style={{ position: 'absolute', left: x + (empty ? -1.4 : HALF_WIDTH[cell.shape] + 0.12) * scale, top: y - 1.45 * scale }}>
              {paint ? <View style={{ width: scale, height: scale, backgroundColor: paint.hex }} /> : null}
              <Text style={{ fontSize: 10 }}>
                {paint ? `${paint.hex}\n${rgbToHex(measured)}\nΔE ${deltaE(measured, hexToRgb(paint.hex)).toFixed(1)}` : empty ? '나무 roof 없음' : '나무'}
              </Text>
            </View>
          );
        }) : null}
      </View>
      <Text>색칩 아래 글자: 디자이너 HEX / 블록 정면에서 잰 평균색 / 둘의 차이(ΔE)</Text>
    </View>
  );
}
