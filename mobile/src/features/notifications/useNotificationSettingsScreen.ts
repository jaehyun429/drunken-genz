// /settings/notifications 로직 (N3) — 모양과 분리 (ROADMAP 2.9). 방해 금지 칸은 없음 (11/24, 서버도 안 읽음 — ROUTING 4.7)
import { router, useFocusEffect, type Href } from 'expo-router';

import { errorText } from '@/api';
import { useMyExperienceBriefs } from '@/features/archive/hooks';

import { SETTING_CATEGORIES, isTypeOn } from './categories';
import { useNotificationSettings, useUpdateNotificationSettings } from './hooks';
import { askPushPermissionOnce, openPhoneSettings, usePushPermission } from './permission';
import { reminderRowLabel } from './reminder';

export function useNotificationSettingsScreen() {
  const settings = useNotificationSettings();
  const experiences = useMyExperienceBriefs();
  const update = useUpdateNotificationSettings();
  const permission = usePushPermission();
  // 리마인드 시트에서 권한을 묻고 돌아왔을 때 배너를 맞춤
  useFocusEffect(permission.refresh);
  const s = settings.data;

  // 진행 중 활동마다 리마인드 (내 경험 가볍게 전부에서 — 12/29)
  const inProgress = (experiences.data ?? []).filter((e) => e.status === 'in_progress');

  return {
    loading: settings.isPending,
    loadError: settings.error ? errorText(settings.error) : null,
    retry: () => void settings.refetch(),
    pushEnabled: s?.pushEnabled ?? true,
    setPushEnabled: (on: boolean) => update.mutate({ pushEnabled: on }),
    categories: SETTING_CATEGORIES.map((c) => ({ ...c, on: s ? isTypeOn(s.types, c.key) : true })),
    setCategory: (key: string, on: boolean) => update.mutate({ type: { key, on } }),
    saving: update.isPending,
    saveError: update.error ? errorText(update.error) : null,
    // '진행 중 활동 리마인드'를 꺼도 활동별 설정은 남고 발송만 멈춤 (서버가 분류를 먼저 봄)
    reminders: inProgress.map((e) => ({ id: e.id, name: e.activityName, label: reminderRowLabel(s?.reminders[e.id]) })),
    remindersLoading: experiences.isPending,
    openReminder: (experienceId: string) => router.push({ pathname: '/settings/reminder/[experienceId]', params: { experienceId } } as unknown as Href),
    permission: permission.status,
    // 맨 위 배너 (NOTI-02-①). 아직 한 번도 안 물었으면 여기서 묻고, 거부돼 있으면 폰 설정으로
    phoneOff: permission.status === 'denied' || permission.status === 'undetermined',
    turnOnPhone: () => {
      if (permission.status === 'denied') return openPhoneSettings();
      void askPushPermissionOnce().then(permission.setStatus).catch(() => permission.setStatus('denied'));
    },
    openPhoneSettings,
  };
}
