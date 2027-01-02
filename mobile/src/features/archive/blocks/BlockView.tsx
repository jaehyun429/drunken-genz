// 내 경험 3D 뷰 (피그마 ARC-01 · ARC-02a): 블록 탑 + 길게 눌렀을 때의 경험 카드. 부모를 꽉 채운다
// 데이터·이동은 모른다 — 화면(ArchiveScreen)이 items 와 콜백을 넘긴다. 색은 피그마 화면에서 잰 임시 값 (P3 토큰 전)
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BlockScene, type BlockSceneProps } from '@/three';

export type BlockItem = {
  id: string;
  title: string;
  genre: string;
  // TODO(디자인): D-10. false 면 색칠 안 된 나무 블록 (피그마 ARC-③)
  done: boolean;
  tags: { status: string; visibility: string };
};

type Props = {
  items: BlockItem[]; // 최신 → 오래된 순 (목록 그대로)
  active: boolean; // 탭이 안 보이면 false
  replayKey?: number;
  onOpen: (id: string) => void; // 완성: 경험 보기
  onContinue: (id: string) => void; // 미완성: 이어서 작성하기
  onMenu?: (id: string) => void; // ⋯
  onStats?: BlockSceneProps['onStats'];
  onUnavailable?: BlockSceneProps['onUnavailable']; // 3D 를 못 띄움 → 화면이 리스트로
};

// 카드 자리. 선택한 블록의 바닥이 늘 화면 48% 에 온다 (src/three/tuning.ts SCENE_CAMERA.selectedBottomAt)
const CARD_TOP = '51%';

export function BlockView({ items, active, replayKey, onOpen, onContinue, onMenu, onStats, onUnavailable }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const blocks = useMemo(() => items.map(({ id, title, genre, done }) => ({ id, title, genre, done })).reverse(), [items]);
  // 지워진 경험이 선택돼 있으면 선택 없음으로 본다
  const selected = items.find((item) => item.id === selectedId) ?? null;

  return (
    <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' }}>
      <BlockScene layout="tower" blocks={blocks} selectedId={selected?.id ?? null} onSelect={setSelectedId} active={active} replayKey={replayKey} onStats={onStats} onUnavailable={onUnavailable} />
      {selected ? (
        <BlockCard
          item={selected}
          onMenu={onMenu && (() => onMenu(selected.id))}
          onPress={() => (selected.done ? onOpen(selected.id) : onContinue(selected.id))}
        />
      ) : null}
    </View>
  );
}

function BlockCard({ item, onPress, onMenu }: { item: BlockItem; onPress: () => void; onMenu?: () => void }) {
  return (
    <View testID="block-card" style={{ position: 'absolute', top: CARD_TOP, left: 16, right: 16, alignItems: 'center' }}>
      <View style={{ width: 0, height: 0, borderLeftWidth: 13, borderRightWidth: 13, borderBottomWidth: 18, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#F8F8F8' }} />
      <View style={{ width: '100%', maxWidth: 420, backgroundColor: '#F8F8F8', borderRadius: 12, padding: 16, gap: 10, boxShadow: '0 3px 10px rgba(40, 50, 80, 0.25)' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 20, fontWeight: '700', color: '#1E1E1E' }}>{item.title}</Text>
          {onMenu ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`${item.title} 메뉴`} onPress={onMenu} hitSlop={12}>
              <Text style={{ fontSize: 20, color: '#777777' }}>⋯</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Tag label={item.tags.status} background="#E9ADA6" color="#8E3B30" />
          <Tag label={item.tags.visibility} background="#F6D58F" color="#8A6417" />
          <Tag label={item.genre} background="#CABBA9" color="#65533F" />
        </View>
        {item.done ? null : <Text style={{ fontSize: 14, color: '#5B78B5' }}>완성되지 않은 경험이에요</Text>}
        <Pressable accessibilityRole="button" onPress={onPress} style={{ backgroundColor: '#6680B9', borderRadius: 8, paddingVertical: 12, alignItems: 'center' }}>
          {/* TODO(디자인): 완성한 경험 카드(ARC-02b) 문구 확인 */}
          <Text style={{ fontSize: 15, fontWeight: '600', color: 'white' }}>{item.done ? '경험 보기' : '이어서 작성하기'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Tag({ label, background, color }: { label: string; background: string; color: string }) {
  return <Text style={{ backgroundColor: background, color, borderRadius: 12, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4, fontSize: 12, fontWeight: '600' }}>{label}</Text>;
}
