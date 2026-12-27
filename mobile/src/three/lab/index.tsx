// 3D 실험실 L1 (P5 전, feat/3d-lab): 색·재질·조명 비교 격자. 웹 전용 — 폰은 index.native.tsx
// 실험이 굳으면 P5 계획대로 src/three/blocks/(재료)·레이아웃으로 옮긴다
import { useEffect, useState } from 'react';
import { Button, Text, View } from 'react-native';

import { Canvas } from '../r3f';
import { loadLabAssets, type LabAssets } from './assets';
import { deltaE, hexToRgb, rgbToHex } from './color';
import { DEFAULT_GLOSSY, DEFAULT_TUNING, GRID, PAINT_COLORS, TUNING_CONTROLS, type Tuning, type ViewAngle } from './constants';
import { CELLS, GridScene, WOOD_ROW, type Reading, type Stats } from './GridScene';

// 색칩: 블록 바로 오른쪽 아래. 모양별 절반 폭
const HALF_WIDTH = { roof: 1.41, block: 1, pillar: 0.8, beam: 2, arch: 2 } as const;

export function Lab3d() {
  const [assets, setAssets] = useState<LabAssets | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tuning, setTuning] = useState<Tuning>(DEFAULT_TUNING);
  const [glossy, setGlossy] = useState(DEFAULT_GLOSSY);
  const [view, setView] = useState<ViewAngle>('front');
  const [reading, setReading] = useState<Reading | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let alive = true;
    loadLabAssets().then(
      (loaded) => alive && setAssets(loaded),
      (reason) => alive && setError(String(reason)),
    );
    return () => {
      alive = false;
    };
  }, []);

  const nudge = (key: keyof Tuning, amount: number, min: number, max: number) =>
    setTuning((now) => ({ ...now, [key]: Math.min(max, Math.max(min, Math.round((now[key] + amount) * 100) / 100)) }));

  const errors = reading
    ? CELLS.filter((cell) => cell.row !== WOOD_ROW).map((cell) =>
        deltaE(reading.cells[cell.key].measured, hexToRgb(PAINT_COLORS[cell.row].hex)))
    : [];
  const averageError = errors.length ? errors.reduce((a, b) => a + b, 0) / errors.length : null;

  return (
    <View testID="lab3d" style={{ gap: 8, backgroundColor: 'white' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        {TUNING_CONTROLS.map(({ key, label, step, min, max }) => (
          <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Button title="−" accessibilityLabel={`${key} 내리기`} onPress={() => nudge(key, -step, min, max)} />
            <Text testID={`value-${key}`}>{label} {tuning[key].toFixed(2)}</Text>
            <Button title="+" accessibilityLabel={`${key} 올리기`} onPress={() => nudge(key, step, min, max)} />
          </View>
        ))}
        <Button title="기본값" onPress={() => { setTuning(DEFAULT_TUNING); setGlossy(DEFAULT_GLOSSY); }} />
        <Button title={glossy ? '페인트 광택 있음' : '페인트 광택 없음'} onPress={() => setGlossy(!glossy)} />
        <Button title={view === 'front' ? '비스듬히 보기' : '정면 보기'} onPress={() => setView(view === 'front' ? 'angled' : 'front')} />
      </View>
      <Text testID="hud">
        draw {stats?.calls ?? '-'} · tris {stats?.triangles ?? '-'} · fps {stats?.fps ?? '-'} · 정면과 HEX 의 평균 차이 ΔE {averageError?.toFixed(1) ?? '-'} (0 = 같음, 약 2 = 겨우 구분)
      </Text>
      {error ? <Text>불러오기 실패: {error}</Text> : null}
      <View style={{ width: '100%', aspectRatio: GRID.width / GRID.height, overflow: 'hidden' }}>
        {assets ? (
          <Canvas flat orthographic dpr={[1, 2]} camera={{ near: 0.1, far: 200 }}>
            <GridScene assets={assets} tuning={tuning} glossy={glossy} view={view} onReading={setReading} onStats={setStats} />
          </Canvas>
        ) : <Text>불러오는 중</Text>}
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
