// 남의 프로필 훅. 서버 미구현 → mock (소윤). 내 프로필은 DB 직접 (useCreateProfile·useMyProfile·useUpdateMyProfile)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import type { MyProfilePatch } from '@/models';

import { nicknameProblem, normalizeNickname } from './nickname';

export function usePublicProfile(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.profiles.detail(userId ?? ''),
    queryFn: () => repos.profiles.getPublic(userId!),
    enabled: !!userId,
  });
}

// 온보딩 프로필 만들기 (PRF-⑨, P2-T3b). 글자 수는 앱이 먼저 막고(서버 안 부름), 연락처 모양은 DB 가 막는다
// 성공하면 세션의 profile 이 true 가 되어 루트 가드가 (app) 홈으로 보낸다 — 여기서 이동하지 않는다
export function useCreateProfile() {
  const session = useSession();
  return useMutation({
    mutationFn: async (input: string) => {
      const problem = nicknameProblem(input);
      if (problem) throw problem;
      await session.createProfile(normalizeNickname(input));
    },
  });
}

// ── 내 프로필 (Supabase 직접, N5) ──
export function useMyProfile() {
  const { userId } = useSession();
  return useQuery({ queryKey: queryKeys.myProfile(userId ?? ''), queryFn: () => repos.myProfile.get(userId!), enabled: !!userId });
}

// 분석에서 확인한 공개용 문장 (프로필 한 문장으로 고를 것). 저장된 것만 읽음 — Claude 안 부름
export function useConfirmedSentence() {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.analysisConfirmedSentence(userId ?? ''),
    queryFn: () => repos.analysis.confirmedSentence({ userId: userId! }),
    enabled: !!userId,
  });
}

export function useUpdateMyProfile() {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: MyProfilePatch) => repos.myProfile.update({ userId: userId!, patch }),
    onSuccess: (p) => qc.setQueryData(queryKeys.myProfile(userId ?? ''), p),
  });
}
