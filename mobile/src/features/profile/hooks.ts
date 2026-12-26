// 남의 프로필 훅. 서버 미구현 → mock (소윤). 내 프로필은 DB 직접 (Supabase 초대 후)
import { useQuery } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';

export function usePublicProfile(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.profiles.detail(userId ?? ''),
    queryFn: () => repos.profiles.getPublic(userId!),
    enabled: !!userId,
  });
}
