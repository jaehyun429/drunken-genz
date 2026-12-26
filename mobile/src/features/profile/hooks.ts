// 남의 프로필 훅. 서버 미구현 → mock (소윤). 내 프로필은 DB 직접 (useCreateProfile)
import { useMutation, useQuery } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';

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
