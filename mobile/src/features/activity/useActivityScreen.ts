// /activity/[id] 로직 (ACT-01 활동 페이지 · ACT-01a 경험 적음). 화면(ActivityScreen)은 이 값만 그린다
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { isAppError } from '@/api';
import { ERROR_MESSAGES } from '@/constants/errors';
import { startRecordForActivity } from '@/features/record/startForActivity';

import { useActivityMore, useActivityPage, useActivitySave } from './hooks';

export function useActivityScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const page = useActivityPage(id);
  const save = useActivitySave(id);
  const [more, setMore] = useState<'reviews' | 'qa' | null>(null);
  const moreQuery = useActivityMore(id, more ?? 'reviews', more !== null);
  const p = page.data;

  // 더보기를 켰으면 그 묶음은 이어 붙인 목록, 아니면 처음 2개
  const reviews = more === 'reviews' && moreQuery.data ? moreQuery.data.pages.flatMap((x) => x.reviews?.items ?? []) : (p?.reviews?.items ?? []);
  const qa = more === 'qa' && moreQuery.data ? moreQuery.data.pages.flatMap((x) => x.qa?.items ?? []) : (p?.qa?.items ?? []);

  const err = page.error;
  return {
    page,
    p,
    notFound: isAppError(err) && err.code === 'NOT_FOUND',
    loadError: err ? (isAppError(err) ? `${ERROR_MESSAGES[err.code]} (${err.code})` : String(err)) : null,
    reviews,
    qa,
    more,
    showMore: (g: 'reviews' | 'qa') => setMore(g),
    moreQuery,
    save,
    // 활동 담기 (ACT-01-③) / 알려드릴까요 좋아요 = 담기 + 알림 (ACT-01a-②)
    toggleSave: () => p && save.mutate({ saved: !p.saved }),
    notifyMe: () => save.mutate({ saved: true, notify: true }),
    saveError: save.error ? (isAppError(save.error) ? `${ERROR_MESSAGES[save.error.code]} (${save.error.code})` : String(save.error)) : null,
    record: () => p && void startRecordForActivity(p.activity),
    openCard: (cardId: string) => router.push(`/card/${cardId}` as Href),
    openQa: (cardId: string, qaId: string) => router.push(`/card/${cardId}?qa=${qaId}` as Href),
    openActivity: (activityId: string) => router.push(`/activity/${activityId}` as Href),
    back: () => (router.canGoBack() ? router.back() : router.replace('/search' as Href)),
  };
}
