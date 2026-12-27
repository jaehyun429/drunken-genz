// 탐색 ?mode=cards (공개 카드 목록) stub. 카드 상세는 CardDetailScreen (EXP-02) + 훅 응답 (ROADMAP P2). 지금은 mock 저장소 (src/api/index.ts)
import { useLocalSearchParams } from 'expo-router';

import { PageDump } from '@/navigation/QueryDump';
import { ScreenStub } from '@/navigation/ScreenStub';

import { useCardList } from '../hooks';

export function ExploreStub() {
  // ?genre= 로 분야 거르기 확인 (mock 은 cardList 안에서만)
  const { genre } = useLocalSearchParams<{ genre?: string }>();
  const list = useCardList(genre ? { genre } : {});
  return <ScreenStub id="explore" extra={<PageDump title="GET /cards (mock)" query={list} />} />;
}
