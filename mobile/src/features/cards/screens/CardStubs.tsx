// 탐색(공개 카드 목록)·카드 상세 stub + 훅 응답 (ROADMAP P2). 지금은 mock 저장소 (src/api/index.ts)
import { useLocalSearchParams } from 'expo-router';

import { PageDump, QueryDump } from '@/navigation/QueryDump';
import { ScreenStub } from '@/navigation/ScreenStub';

import { useCardDetail, useCardList } from '../hooks';

export function ExploreStub() {
  // ?genre= 로 분야 거르기 확인 (mock 은 cardList 안에서만)
  const { genre } = useLocalSearchParams<{ genre?: string }>();
  const list = useCardList(genre ? { genre } : {});
  return <ScreenStub id="explore" extra={<PageDump title="GET /cards (mock)" query={list} />} />;
}

export function CardStub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const detail = useCardDetail(id);
  return <ScreenStub id="card" extra={<QueryDump title="GET /cards/{id} (mock)" query={detail} />} />;
}
