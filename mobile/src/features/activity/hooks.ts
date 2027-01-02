// 활동 페이지 훅 (ACT-01, 재현 #55). 전부 Claude 안 부름
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import type { ActivityPage } from '@/models';

export function useActivityPage(activityId: string) {
  return useQuery({ queryKey: queryKeys.activityPage(activityId), queryFn: () => repos.activities.page(activityId), enabled: !!activityId });
}

// 후기·Q&A 더보기: 그 묶음만 20개씩 (서버 group=reviews|qa). 켰을 때만 부름
export function useActivityMore(activityId: string, group: 'reviews' | 'qa', enabled: boolean) {
  return useInfiniteQuery({
    queryKey: queryKeys.activityPage(activityId, group),
    queryFn: ({ pageParam }) => repos.activities.page(activityId, { group, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last[group]?.nextCursor ?? undefined,
    enabled: enabled && !!activityId,
  });
}

// 담기·빼기 → 페이지 캐시의 saved·notify 만 고침
export function useActivitySave(activityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { saved: boolean; notify?: boolean }) =>
      input.saved ? repos.activities.save(activityId, input.notify ?? false) : repos.activities.unsave(activityId),
    onSuccess: (r) => {
      qc.setQueryData<ActivityPage>(queryKeys.activityPage(activityId), (p) => (p ? { ...p, saved: r.saved, notify: r.notify } : p));
      void qc.invalidateQueries({ queryKey: queryKeys.activitiesSaved });
    },
  });
}

// 보관소 '담은 활동' (N8). Claude 안 부름
export function useSavedActivities(enabled = true) {
  return useQuery({ queryKey: queryKeys.activitiesSaved, queryFn: () => repos.activities.saved(), enabled });
}
