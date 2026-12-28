// 3D 실험실 (P5 전, feat/3d-lab): 탑 배치(L2)와 색 비교 격자(L1). 웹 전용 — 폰은 index.native.tsx
// 실험이 굳으면 P5 계획대로 src/three/blocks/(재료)로 옮긴다
import { useEffect, useState } from 'react';
import { Button, Text, View } from 'react-native';

import { loadBlockAssets, type BlockAssets } from '../assets';
import { AppPreview } from './AppPreview';
import { DEFAULT_GLOSSY, DEFAULT_TUNING, TUNING_CONTROLS, type Tuning, type ViewAngle } from './constants';
import { GridPanel } from './GridPanel';
import type { Stats } from './parts';
import { TowerPanel } from './TowerPanel';

export function Lab3d() {
  const [assets, setAssets] = useState<BlockAssets | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'app' | 'tower' | 'grid'>('app');
  const [tuning, setTuning] = useState<Tuning>(DEFAULT_TUNING);
  const [glossy, setGlossy] = useState(DEFAULT_GLOSSY);
  const [view, setView] = useState<ViewAngle>('front');
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let alive = true;
    loadBlockAssets().then(
      (loaded) => alive && setAssets(loaded),
      (reason) => alive && setError(String(reason)),
    );
    return () => {
      alive = false;
    };
  }, []);

  const nudge = (key: keyof Tuning, amount: number, min: number, max: number) =>
    setTuning((now) => ({ ...now, [key]: Math.min(max, Math.max(min, Math.round((now[key] + amount) * 100) / 100)) }));

  return (
    <View testID="lab3d" style={{ gap: 8, backgroundColor: 'white' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <Button title="앱 화면 보기" disabled={mode === 'app'} onPress={() => setMode('app')} />
        <Button title="탑 보기" disabled={mode === 'tower'} onPress={() => setMode('tower')} />
        <Button title="색 격자 보기" disabled={mode === 'grid'} onPress={() => setMode('grid')} />
        {TUNING_CONTROLS.map(({ key, label, step, min, max }) => (
          <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Button title="−" accessibilityLabel={`${key} 내리기`} onPress={() => nudge(key, -step, min, max)} />
            <Text testID={`value-${key}`}>{label} {tuning[key].toFixed(2)}</Text>
            <Button title="+" accessibilityLabel={`${key} 올리기`} onPress={() => nudge(key, step, min, max)} />
          </View>
        ))}
        <Button title="기본값" onPress={() => { setTuning(DEFAULT_TUNING); setGlossy(DEFAULT_GLOSSY); }} />
        <Button title={glossy ? '페인트 광택 있음' : '페인트 광택 없음'} onPress={() => setGlossy(!glossy)} />
        {mode === 'grid' ? (
          <Button title={view === 'front' ? '비스듬히 보기' : '정면 보기'} onPress={() => setView(view === 'front' ? 'angled' : 'front')} />
        ) : null}
      </View>
      <Text testID="hud">draw {stats?.calls ?? '-'} · tris {stats?.triangles ?? '-'} · fps {stats?.fps ?? '-'}</Text>
      {error ? <Text>불러오기 실패: {error}</Text> : null}
      {!assets && !error ? <Text>불러오는 중</Text> : null}
      {mode === 'app' ? <AppPreview onStats={setStats} /> : null}
      {assets && mode === 'tower' ? <TowerPanel assets={assets} tuning={tuning} glossy={glossy} onStats={setStats} /> : null}
      {assets && mode === 'grid' ? <GridPanel assets={assets} tuning={tuning} glossy={glossy} view={view} onStats={setStats} /> : null}
    </View>
  );
}
