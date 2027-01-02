// 내 경험(보관소) 로직 — ARC-01·02 (기능명세서 11.3, 12/28 하영). 모양과 분리 (ROADMAP 2.9): view 는 screens/ArchiveScreen
// 데이터: 내 경험 Supabase `experience`(최신순 20개씩), 내 질문 `question`(경험마다 질문 수·담은 질문), 쓰다 만 기록은 폰 draft
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState } from 'react';

import { GENRES } from '@/constants/choices';
import { hasContent } from '@/features/record/draft';
import { useSavedActivities } from '@/features/activity/hooks';
import { useDraftStore } from '@/features/record/draftStore';
import { readFields } from '@/features/record/fields';
import type { MyExperience, MyQuestion } from '@/models';

import { useAllMyQuestions, useMyExperiences } from './hooks';

// ?section= (ROUTING 4.2). 모르는 값이면 내 경험
export type ArchiveSection = 'experiences' | 'questions' | 'helpful';
export const toArchiveSection = (v: unknown): ArchiveSection => (v === 'questions' || v === 'helpful' ? v : 'experiences');
export type ArchiveSort = 'recent' | 'genre';
export type SavedFilter = 'all' | 'try_next' | 'imagine' | 'done';

export const VISIBILITY_LABEL: Record<string, string> = { private: '나만 보기', anonymous: '익명 공개', profile: '프로필 공개' };

export function useArchive() {
  const params = useLocalSearchParams<{ section?: string }>();
  const section = toArchiveSection(params.section);
  const [sort, setSort] = useState<ArchiveSort>('recent');
  const [savedFilter, setSavedFilter] = useState<SavedFilter>('all');
  const list = useMyExperiences();
  const questions = useAllMyQuestions();
  const draft = useDraftStore((s) => s.newDraft);
  // 담은 활동 (N8, 서버 GET /activities/saved) — '담은 질문' 영역을 열었을 때만 부름
  const savedActivities = useSavedActivities(section === 'questions');

  const experiences = useMemo(() => list.data?.pages.flatMap((p) => p.items) ?? [], [list.data]);
  const byId = useMemo(() => new Map(experiences.map((e) => [e.id, e])), [experiences]);

  // 경험마다 질문 수 ("이 경험에서 나온 질문 N")
  const questionCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const q of questions.data ?? []) if (q.experienceId) m.set(q.experienceId, (m.get(q.experienceId) ?? 0) + 1);
    return m;
  }, [questions.data]);

  // 고정은 정렬과 관계없이 맨 위 (ARC-④). 나머지는 최신순 또는 분야별 묶음 (ARC-②)
  const pinned = experiences.filter((e) => e.pinned);
  const rest = experiences.filter((e) => !e.pinned);
  const groups: { title: string | null; items: MyExperience[] }[] =
    sort === 'recent'
      ? [{ title: null, items: rest }]
      : [...GENRES, '그 밖'].map((g) => ({ title: g, items: rest.filter((e) => (g === '그 밖' ? !(GENRES as readonly string[]).includes(e.genre) : e.genre === g)) })).filter((g) => g.items.length);

  // 담은 질문 (ARC-02): 담은 것 + 해봤어요로 이은 것. 해봤어요는 아래로 (ARC-⑩). 경험별로 묶음 (ARC-⑪)
  const keptQuestions = (questions.data ?? []).filter((q) => (q.saved || q.linkedExperienceId) && q.type !== 'write_more');
  const filtered = keptQuestions.filter((q) =>
    savedFilter === 'all' ? true : savedFilter === 'done' ? !!q.linkedExperienceId : q.type === savedFilter && !q.linkedExperienceId,
  );
  const ordered = [...filtered.filter((q) => !q.linkedExperienceId), ...filtered.filter((q) => q.linkedExperienceId)];
  const questionGroups: { title: string; items: MyQuestion[] }[] = [];
  for (const q of ordered) {
    const title = (q.experienceId && byId.get(q.experienceId)?.activityName) || q.sourceActivityName;
    const g = questionGroups.find((x) => x.title === title);
    if (g) g.items.push(q);
    else questionGroups.push({ title, items: [q] });
  }

  // 작성 중 (ARC-③): 폰에 남은 새 기록 1개 (draft 는 하나만 둠)
  const draftName = hasContent(draft) ? readFields(draft.fields).activityName.trim() || '이름 없는 기록' : null;

  return {
    section,
    setSection: (s: ArchiveSection) => router.setParams({ section: s }),
    sort,
    setSort,
    list,
    experiences,
    total: experiences.length + (list.hasNextPage ? '+' : ''),
    pinned,
    groups,
    questionCount,
    questions,
    keptCount: keptQuestions.filter((q) => q.saved).length,
    savedFilter,
    setSavedFilter,
    questionGroups,
    linkedName: (id: string | null) => (id ? (byId.get(id)?.activityName ?? '내 기록') : null),
    draftName,
    resumeDraft: () => router.push('/record' as Href),
    newRecord: () => router.push('/record' as Href),
    // ARC-03 '내 분석': 보관소 섹션인지 /analysis 와 같은 화면인지 미결 (ROUTING 8장) → 임시로 /analysis 링크 (12/28)
    openAnalysis: () => router.push('/analysis' as Href),
    openExperience: (id: string) => router.push({ pathname: '/experience/[id]', params: { id } } as unknown as Href),
    openQuestions: (id: string) => router.push({ pathname: '/experience/[id]/questions', params: { id } } as unknown as Href),
    savedActivities,
    openActivity: (id: string) => router.push({ pathname: '/activity/[id]', params: { id } } as unknown as Href),
    openRelated: (questionId: string) => router.push({ pathname: '/question/[id]', params: { id: questionId } } as unknown as Href),
  };
}
