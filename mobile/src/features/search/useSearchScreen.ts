// /search 로직 (EXP-03 찾아보기 · 03a 결과 · 03b 결과 없음). 화면(SearchScreen)은 이 값만 그린다
// 주소 ?q=&group= (ROUTING EXP-03a) — 검색하면 주소에 남아 뒤로가기·딥링크가 같은 결과
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { useAllMyQuestions, useMyExperiences } from '@/features/archive/hooks';
import type { MyQuestion } from '@/models';

import { useGenreActivities, useRecentSearches, useSearchResults } from './hooks';
import { isEmptyResult, questionSearchTerm, searchable, seedsFrom, toGroupKey, type SearchGroupKey } from './search';

export function useSearchScreen() {
  const params = useLocalSearchParams<{ q?: string; group?: string }>();
  const q = (params.q ?? '').trim();
  const group = toGroupKey(params.group);
  const [input, setInput] = useState(q);
  const [genre, setGenre] = useState<string | null>(null);

  const recent = useRecentSearches();
  const experiences = useMyExperiences();
  const questions = useAllMyQuestions();
  const results = useSearchResults(q, group);
  const genreList = useGenreActivities(genre);

  const go = (next: string, nextGroup: SearchGroupKey = 'all') => {
    const t = next.trim();
    setInput(t);
    if (!searchable(t)) return;
    recent.add(t);
    router.setParams({ q: t, group: nextGroup });
  };

  const pages = results.data?.pages ?? [];
  const first = pages[0];
  // 한 묶음만 볼 때는 쪽을 이어 붙임
  const merged = first
    ? {
        activities: first.activities ? { ...first.activities, items: pages.flatMap((p) => p.activities?.items ?? []) } : null,
        content: first.content ? { ...first.content, items: pages.flatMap((p) => p.content?.items ?? []) } : null,
        qa: first.qa ? { ...first.qa, items: pages.flatMap((p) => p.qa?.items ?? []) } : null,
        suggestions: first.suggestions,
      }
    : null;

  return {
    q,
    group,
    input,
    setInput,
    submit: () => go(input, 'all'),
    tooShort: input.trim().length > 0 && !searchable(input),
    searching: !!q,
    results,
    merged,
    empty: merged ? isEmptyResult(merged) : false,
    setGroup: (g: SearchGroupKey) => router.setParams({ q, group: g }),
    // 처음 화면 (검색 전)
    recent,
    pickRecent: (t: string) => go(t),
    seeds: seedsFrom(experiences.data?.pages.flatMap((p) => p.items).slice(0, 3) ?? []),
    pickSeed: (t: string) => go(t),
    savedQuestions: (questions.data ?? []).filter((x) => x.saved),
    searchQuestion: (x: MyQuestion) => go(questionSearchTerm(x)),
    genre,
    setGenre: (g: string) => setGenre((cur) => (cur === g ? null : g)),
    genreList,
    clear: () => {
      setInput('');
      router.setParams({ q: '', group: 'all' });
    },
    // 공식 활동 → 활동 페이지 (ACT-01, ROUTING v0.3.16)
    openActivity: (id: string) => router.push(`/activity/${id}` as Href),
    openCard: (id: string) => router.push(`/card/${id}` as Href),
    openQa: (cardId: string, qaId: string) => router.push(`/card/${cardId}?qa=${qaId}` as Href),
    back: () => (router.canGoBack() ? router.back() : router.replace('/explore' as Href)),
  };
}
