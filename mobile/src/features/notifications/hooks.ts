// 알림 설정 훅 (N2·N3). Supabase 직접, Claude 안 부름
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import type { Reminder } from '@/models';

export function useNotificationSettings() {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.notificationSettings(userId ?? ''),
    queryFn: () => repos.settings.get(userId!),
    enabled: !!userId,
  });
}

// 리마인드 넣기·끄기 → 받은 설정으로 캐시 교체
export function useSetReminder(experienceId: string) {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reminder: Reminder | null) => repos.settings.setReminder({ userId: userId!, experienceId, reminder }),
    onSuccess: (settings) => qc.setQueryData(queryKeys.notificationSettings(userId ?? ''), settings),
  });
}
