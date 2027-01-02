// /profile 내 프로필 로직 (N5, PRF) — 모양과 분리. "내 프로필 = 남이 보는 화면 + 편집 버튼" (CLAUDE.md 8장)
import { router, type Href } from 'expo-router';

import { errorText } from '@/api';
import { useAnalysisCard } from '@/features/analysis/useAnalysisCard';
import { useMyExperienceBriefs } from '@/features/archive/hooks';

import { useMyProfile, useUpdateMyProfile } from './hooks';
import { SHOW_LABELS, canToggleShow, fieldState, identifiable } from './profileForm';
import { profileRecords } from './profileRecords';
import { useProfileQa } from './useProfileQa';

export function useMyProfileScreen() {
  const profile = useMyProfile();
  const experiences = useMyExperienceBriefs();
  const analysis = useAnalysisCard();
  const update = useUpdateMyProfile();
  const p = profile.data;
  const all = experiences.data ?? [];
  const qa = useProfileQa(all);

  return {
    loading: profile.isPending,
    loadError: profile.error ? errorText(profile.error) : null,
    retry: () => void profile.refetch(),
    nickname: p?.nickname ?? '',
    fields: p
      ? [
          { label: SHOW_LABELS.school, value: p.school, state: fieldState(p.school, p.show.school) },
          { label: SHOW_LABELS.major, value: p.majorField, state: fieldState(p.majorField, p.show.major) },
          { label: SHOW_LABELS.grade, value: p.grade, state: fieldState(p.grade, p.show.grade) },
        ]
      : [],
    bio: { value: p?.bio ?? null, state: fieldState(p?.bio ?? null, p?.show.bio ?? false) },
    // Q&A 기록 공개 (PRF-⑦) — 편집의 스위치와 같은 값(profile.show_qa), 여기서는 누르면 바로 저장
    qaShown: p?.show.qa ?? false,
    canToggleQa: canToggleShow(p?.schoolVerified ?? false, p?.show.qa ?? false) && !update.isPending,
    setQaShown: (qa: boolean) => update.mutate({ show: { qa } }),
    qaError: update.error ? errorText(update.error) : null,
    verified: p?.schoolVerified ?? false,
    identifiable: p ? identifiable(p.show) : false,
    // 프로필로 공개한 내 경험 (내 기록 전체에서). 학교 인증 전엔 늘 없음
    cardsLoading: experiences.isPending,
    cardsError: experiences.error ? errorText(experiences.error) : null,
    retryCards: () => void experiences.refetch(),
    profileCards: profileRecords(all).map((e) => ({ id: e.id, name: e.activityName })),
    qa,
    openQa: (experienceId: string, qaId: string) => router.push({ pathname: '/card/[id]', params: { id: experienceId, qa: qaId } } as unknown as Href),
    analysis,
    openReach: () => router.push('/reach' as Href),
    openEdit: () => router.push('/profile-edit' as Href),
    settings: [
      { label: '알림 설정', open: () => router.push('/settings/notifications' as Href) },
      { label: '공개 기본값', open: () => router.push('/settings/publish-default' as Href) },
      { label: '계정', open: () => router.push('/settings/account' as Href) },
      // 시안에 없음 — 약관·처리방침·앱 버전으로 가는 길
      { label: '약관·앱 정보', open: () => router.push('/settings' as Href) },
    ],
    openCard: (id: string) => router.push({ pathname: '/experience/[id]', params: { id } } as unknown as Href),
  };
}
