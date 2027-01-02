// /profile-edit 로직 (N5, PRF-⑩) — 모양과 분리. 저장은 바꾼 칸만, 성공하면 닫기
// 학교 인증 전엔 '남에게 보일 칸' 켜기를 잠금 — 프로필 공개(visibility=profile)를 서버가 403 으로 막아서 (publish/router.py) 켜도 쓸 데가 없음
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText } from '@/api';

import { useConfirmedSentence, useMyProfile, useUpdateMyProfile } from './hooks';
import { bioOptions, effectiveShow, formFromProfile, identifiable, profilePatch, profileProblems, type ProfileForm, type ShowKey } from './profileForm';

export function useProfileEdit() {
  const profile = useMyProfile();
  const update = useUpdateMyProfile();
  const sentence = useConfirmedSentence();
  const [edited, setEdited] = useState<ProfileForm | null>(null);
  const p = profile.data;
  const form = edited ?? (p ? formFromProfile(p) : null);
  const problems = form ? profileProblems(form) : {};
  const patch = p && form ? profilePatch(p, form) : {};
  const changed = Object.keys(patch).length > 0;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/profile' as Href));

  const set = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => form && setEdited({ ...form, [key]: value });

  return {
    loading: profile.isPending,
    loadError: profile.error ? errorText(profile.error) : null,
    form,
    problems,
    set,
    toggleShow: (key: ShowKey) => form && setEdited({ ...form, show: { ...form.show, [key]: !form.show[key] } }),
    // 한 문장 (PRF-02). 확인한 문장도 쓰던 문장도 없으면 빈 목록 → 안내만
    bio: {
      loading: sentence.isPending,
      error: sentence.error ? errorText(sentence.error) : null,
      retry: () => void sentence.refetch(),
      options: bioOptions(p?.bio ?? null, sentence.data ?? null),
      hasConfirmed: !!sentence.data,
    },
    verified: p?.schoolVerified ?? false,
    // 화면에 보이는 공개 = 값이 없으면 꺼짐 (저장도 이 값)
    show: form ? effectiveShow(form) : null,
    identifiable: form ? identifiable(effectiveShow(form)) : false,
    canSave: changed && !Object.keys(problems).length && !update.isPending,
    saving: update.isPending,
    saveError: update.error ? errorText(update.error) : null,
    save: () => update.mutate(patch, { onSuccess: close }),
    close,
  };
}
