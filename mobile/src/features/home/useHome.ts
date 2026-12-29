// 홈 로직 (HOME-01, N6) — 모양과 분리 (ROADMAP 2.9). 순서 (CLAUDE.md 10장): 알림 → 바로가기 → 이번 주 체크 → 미뤄둔 경험 → 질문 2개 → 분석
// 전부 내 데이터 Supabase 직접 + 폰 임시저장. Claude 안 부름
import { useQuery } from '@tanstack/react-query';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';

import { errorText, repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import { useAllMyQuestions } from '@/features/archive/hooks';
import { useUnreadCount } from '@/features/notifications/inboxHooks';
import { hasContent, isDraftExpired } from '@/features/record/draft';
import { useDraftStore } from '@/features/record/draftStore';
import { readFields } from '@/features/record/fields';

import { WEEK_LABELS, deferredActivities, kstWeek, recordedDays } from './week';

// TODO(기획): 홈 질문 2개를 어떻게 고르는지 — 지금은 해볼 것·상상해보기 중 해봤어요 안 한 최신 2개
const HOME_QUESTIONS = 2;

export function useHome() {
  const { userId } = useSession();
  // 이번 주 기준 시각 — 화면에 돌아올 때마다 다시 (자정을 넘겨 켜 둔 경우)
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(useCallback(() => setNow(Date.now()), []));
  const week = kstWeek(now);

  const weekData = useQuery({
    queryKey: queryKeys.homeWeek(userId ?? '', week.sinceDate),
    queryFn: () => repos.home.week({ userId: userId!, since: week.since, sinceDate: week.sinceDate }),
    enabled: !!userId,
  });
  const questions = useAllMyQuestions();
  const unread = useUnreadCount();
  const draft = useDraftStore((s) => s.newDraft);

  const checks = weekData.data ? recordedDays(week, weekData.data) : null;
  const draftItem = hasContent(draft) && !isDraftExpired(draft, now) ? { name: readFields(draft.fields).activityName.trim() || '이름 없는 기록' } : null;
  const picked = (questions.data ?? [])
    .filter((q) => (q.type === 'try_next' || q.type === 'imagine') && !q.linkedExperienceId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, HOME_QUESTIONS);
  // 더 적어보기 (REC-08-②: 넘긴 질문은 홈에 남음) — 답 안 한 write_more 최신 2개. TODO(기획): 개수
  const writeMore = (questions.data ?? [])
    .filter((q) => q.type === 'write_more' && !q.answer)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, HOME_QUESTIONS);

  return {
    unreadCount: unread.data ?? 0,
    openInbox: () => router.push('/notifications' as Href),
    openRecord: () => router.push('/record' as Href),
    week: {
      loading: weekData.isPending,
      error: weekData.error ? errorText(weekData.error) : null,
      retry: () => void weekData.refetch(),
      days: week.days.map((d, i) => ({ label: WEEK_LABELS[i], done: checks?.[i] ?? false, today: d === week.today })),
      count: checks?.filter(Boolean).length ?? 0,
    },
    deferred: {
      draft: draftItem,
      activities: weekData.data ? deferredActivities(week, weekData.data) : [],
    },
    openDraft: () => router.push('/record' as Href),
    openLogNew: (id: string) => router.push({ pathname: '/experience/[id]/log/new', params: { id } } as unknown as Href),
    questions: {
      loading: questions.isPending,
      error: questions.error ? errorText(questions.error) : null,
      items: picked.map((q) => ({ id: q.id, text: q.text, from: q.sourceActivityName, experienceId: q.experienceId })),
    },
    writeMore: writeMore.map((q) => ({ id: q.id, text: q.text, from: q.sourceActivityName })),
    openWriteMore: (id: string) => router.push({ pathname: '/question/[id]/answer', params: { id } } as unknown as Href),
    openQuestion: (id: string) => router.push({ pathname: '/question/[id]', params: { id } } as unknown as Href),
    openMoreQuestions: (experienceId: string | null) =>
      router.push((experienceId ? { pathname: '/explore', params: { experienceId } } : '/explore') as unknown as Href),
  };
}
