// /profile 내 프로필 로직 (N5, PRF) — 모양과 분리. "내 프로필 = 남이 보는 화면 + 편집 버튼" (CLAUDE.md 8장)
import { router, type Href } from 'expo-router';

import { errorText } from '@/api';
import { useMyExperiences } from '@/features/archive/hooks';

import { useMyProfile } from './hooks';
import { SHOW_LABELS, fieldState, identifiable } from './profileForm';

export function useMyProfileScreen() {
  const profile = useMyProfile();
  const experiences = useMyExperiences();
  const p = profile.data;
  // 프로필로 공개한 내 경험 (보관소에서 불러온 것 중 — 첫 쪽 20개). 학교 인증 전엔 늘 없음
  const profileCards = (experiences.data?.pages ?? []).flatMap((pg) => pg.items).filter((e) => e.visibility === 'profile');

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
          { label: SHOW_LABELS.bio, value: p.bio, state: fieldState(p.bio, p.show.bio) },
        ]
      : [],
    qaShown: p?.show.qa ?? false,
    verified: p?.schoolVerified ?? false,
    identifiable: p ? identifiable(p.show) : false,
    profileCards: profileCards.map((e) => ({ id: e.id, name: e.activityName })),
    openEdit: () => router.push('/profile-edit' as Href),
    openSettings: () => router.push('/settings' as Href),
    openCard: (id: string) => router.push({ pathname: '/experience/[id]', params: { id } } as unknown as Href),
  };
}
