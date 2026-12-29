// /settings/notifications 로직 (N3) — 모양과 분리 (ROADMAP 2.9). 방해 금지 칸은 없음 (11/24, 서버도 안 읽음 — ROUTING 4.7)
import { router, type Href } from 'expo-router';

import { errorText } from '@/api';
import { useMyExperiences } from '@/features/archive/hooks';

import { SETTING_CATEGORIES, isTypeOn } from './categories';
import { useNotificationSettings, useUpdateNotificationSettings } from './hooks';
import { openPhoneSettings, usePushPermission } from './permission';
import { reminderLabel } from './reminder';

export function useNotificationSettingsScreen() {
  const settings = useNotificationSettings();
  const experiences = useMyExperiences();
  const update = useUpdateNotificationSettings();
  const permission = usePushPermission();
  const s = settings.data;

  // 진행 중 활동마다 리마인드 (보관소 목록에서 불러온 것만 — 첫 쪽 20개. TODO: 진행 중만 따로 읽기)
  const inProgress = (experiences.data?.pages ?? []).flatMap((p) => p.items).filter((e) => e.status === 'in_progress');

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
    reminders: inProgress.map((e) => {
      const r = s?.reminders[e.id];
      return { id: e.id, name: e.activityName, label: r ? reminderLabel(r) : '받지 않음' };
    }),
    remindersLoading: experiences.isPending,
    openReminder: (experienceId: string) => router.push({ pathname: '/settings/reminder/[experienceId]', params: { experienceId } } as unknown as Href),
    permission: permission.status,
    openPhoneSettings,
  };
}
