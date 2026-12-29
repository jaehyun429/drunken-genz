// 알림 설정 훅 (N2·N3). Supabase 직접, Claude 안 부름
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import { setDraftReminderOn } from '@/features/record/draftReminder';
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

// 푸시 전체·분류 켬/끔. 미뤄둔 경험(draft)은 로컬 알림이라 폰 예약도 같이
export function useUpdateNotificationSettings() {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: { pushEnabled?: boolean; type?: { key: string; on: boolean } }) => repos.settings.update({ userId: userId!, ...patch }),
    onSuccess: (settings, patch) => {
      qc.setQueryData(queryKeys.notificationSettings(userId ?? ''), settings);
      if (patch.type?.key === 'draft') void setDraftReminderOn(patch.type.on);
    },
  });
}
