// 앱에 들어갈 모습 미리보기: 폰 크기 틀 안에 실제로 쓰는 BlockView 를 가짜 경험으로 그린다
import { useMemo, useState } from 'react';
import { Button, Text, View } from 'react-native';

import { BlockView } from '@/features/archive/blocks/BlockView';

import { MAX_COUNT } from './constants';
import type { Stats } from './parts';

const TITLES = ['학습 튜터링', '축제 부스 운영', '교내 해커톤', '카페 아르바이트', '밴드 공연'];
const GENRES = ['교육·멘토링', '행사 운영', '개발·IT', '서비스·응대', '음악·공연'];

export function AppPreview({ onStats }: { onStats: (stats: Stats) => void }) {
  const [count, setCount] = useState(5);
  const [replayKey, setReplayKey] = useState(0);
  const [message, setMessage] = useState('');
  // 최신 → 오래된 순. 최신 2개는 미완성
  const items = useMemo(() => Array.from({ length: count }, (_, i) => {
    const n = count - 1 - i;
    return { id: `fake-${n}`, title: TITLES[n % TITLES.length], genre: GENRES[n % GENRES.length], done: i >= 2, tags: { status: i >= 2 ? '끝' : '진행 중', visibility: '나만 보기' } };
  }), [count]);

  return (
    <View style={{ gap: 8, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Text testID="preview-count">경험 {count}개</Text>
        <Button title="경험 빼기" disabled={count === 0} onPress={() => setCount(count - 1)} />
        <Button title="경험 추가" disabled={count === MAX_COUNT} onPress={() => setCount(count + 1)} />
        <Button title="다시 쌓기" onPress={() => setReplayKey(replayKey + 1)} />
        <Text>{message}</Text>
      </View>
      <View testID="app-preview" style={{ width: 390, height: 760, borderRadius: 24, overflow: 'hidden' }}>
        <BlockView items={items} active replayKey={replayKey} onStats={onStats} onOpen={(id) => setMessage(`경험 보기 ${id}`)} onContinue={(id) => setMessage(`이어서 작성 ${id}`)} onMenu={(id) => setMessage(`메뉴 ${id}`)} />
      </View>
    </View>
  );
}
