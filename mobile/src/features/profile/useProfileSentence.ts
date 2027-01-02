// 분석의 공개용 문장을 "내 프로필에 넣기" (POL-37, ANA-01-④) — 기본은 안 넣음, 켤 때만 profile.bio 에 저장
// 확인한(맞아요·수정할게요) 문장만. 프로필 편집(PRF-02)의 한 문장과 같은 값이라 어느 쪽에서 바꿔도 같이 바뀜
import { errorText } from '@/api';
import type { MyProfile, MyProfilePatch } from '@/models';

import { useConfirmedSentence, useMyProfile, useUpdateMyProfile } from './hooks';

export function sentenceState(p: Pick<MyProfile, 'bio' | 'show'>, sentence: string): { on: boolean; sub: string } {
  const on = p.bio === sentence;
  if (on) return { on, sub: p.show.bio ? '프로필에서 다른 사람에게도 보여요' : '지금은 나에게만 보여요. 공개는 프로필 편집에서 정해요' };
  if (!p.bio) return { on, sub: '넣어도 프로필 편집에서 공개를 켜기 전에는 나에게만 보여요' };
  return { on, sub: `지금 프로필에 있는 문장 대신 들어가요${p.show.bio ? '. 공개 중이라 바로 보여요' : ''}` };
}

// 빼면 공개도 같이 끔 (값이 없는데 공개 켜짐 X — profileForm effectiveShow 와 같은 규칙)
export const sentencePatch = (p: Pick<MyProfile, 'show'>, sentence: string, on: boolean): MyProfilePatch =>
  on ? { bio: sentence } : { bio: null, ...(p.show.bio ? { show: { bio: false } } : {}) };

// 고를 수 없으면 null (문장을 아직 확인 안 함 · 프로필을 못 읽음)
export function useProfileSentence() {
  const sentence = useConfirmedSentence().data;
  const p = useMyProfile().data;
  const update = useUpdateMyProfile();
  if (!sentence || !p) return null;
  return {
    ...sentenceState(p, sentence),
    busy: update.isPending,
    error: update.error ? errorText(update.error) : null,
    set: (on: boolean) => update.mutate(sentencePatch(p, sentence, on)),
  };
}
