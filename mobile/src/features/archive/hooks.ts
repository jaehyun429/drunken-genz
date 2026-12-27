// 보관소 훅 (P2-T4). 내 경험을 Supabase 에서 읽기만. 화면은 이 훅만 부른다
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';

// 최신순 20개씩. 로그인 안 됐으면 부르지 않음
export function useMyExperiences() {
  const { userId } = useSession();
  return useInfiniteQuery({
    queryKey: queryKeys.archive.list(userId ?? ''),
    queryFn: ({ pageParam }) => repos.archive.listMine({ userId: userId!, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!userId,
  });
}

// 없거나 남의 것 → AppError NOT_FOUND (화면은 이동하지 않고 안에서 표시, ROUTING 6장)
export function useMyExperience(experienceId: string | undefined) {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.archive.detail(userId ?? '', experienceId ?? ''),
    queryFn: () => repos.archive.getMine({ userId: userId!, id: experienceId! }),
    enabled: !!userId && !!experienceId,
  });
}
