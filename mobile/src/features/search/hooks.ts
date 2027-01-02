// 찾아보기 훅. GET /search·/activities/by-genre 는 Claude 안 부름. 최근 검색어는 폰에만 (ROUTING EXP-03a)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';

import { addRecent, searchable, type SearchGroupKey } from './search';

const RECENT_KEY = 'search-recent';

export function useSearchResults(q: string, group: SearchGroupKey) {
  return useInfiniteQuery({
    queryKey: queryKeys.cards.search({ q, group }),
    queryFn: ({ pageParam }) => repos.cards.search({ q, group, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    // 전체 보기는 묶음별 3개 미리보기라 더 불러오기 없음 (더보기 = 그 묶음 필터)
    getNextPageParam: (last) => (group === 'all' ? undefined : (last[group]?.nextCursor ?? undefined)),
    enabled: searchable(q),
  });
}

export function useGenreActivities(genre: string | null) {
  return useQuery({
    queryKey: ['activities', 'by-genre', genre ?? ''] as const,
    queryFn: () => repos.activities.byGenre(genre!),
    enabled: !!genre,
  });
}

// 최근 검색어 — 폰 저장소가 막혀도(웹 사생활 모드 등) 화면은 그대로 돌아가게
export function useRecentSearches() {
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    AsyncStorage.getItem(RECENT_KEY)
      .then((v) => setRecent(v ? (JSON.parse(v) as string[]) : []))
      .catch(() => undefined);
  }, []);
  const save = useCallback((next: string[]) => {
    setRecent(next);
    AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);
  return {
    recent,
    add: (q: string) => save(addRecent(recent, q)),
    remove: (q: string) => save(recent.filter((x) => x !== q)),
    clear: () => save([]),
  };
}
