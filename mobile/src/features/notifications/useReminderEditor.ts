// 활동별 리마인드 로직 (REC-07a-④·REC-09-④, /settings/reminder/[experienceId]) — 모양과 분리 (ROADMAP 2.9)
// 순서 (명세): 요일·시간 고르기 → 받기 → 앱 푸시 권한 (처음 한 번) → 저장. 권한을 거부해도 저장은 함 (서버 알림함·배지엔 쌓임)
import { useState } from 'react';

import { errorText } from '@/api';
import { useMyExperience } from '@/features/archive/hooks';
import type { Reminder } from '@/models';

import { useNotificationSettings, useSetReminder } from './hooks';
import { askPushPermissionOnce, openPhoneSettings, usePushPermission } from './permission';
import { defaultReminder, normalizeTime, reminderLabel, reminderProblem, toggleDay } from './reminder';

export function useReminderEditor(experienceId: string) {
  const settings = useNotificationSettings();
  const experience = useMyExperience(experienceId);
  const permission = usePushPermission();
  const save = useSetReminder(experienceId);
  const [days, setDays] = useState<number[] | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [done, setDone] = useState<'saved' | 'off' | null>(null);

  const e = experience.data;
  const current = settings.data?.reminders[experienceId] ?? null;
  const fallback = e ? defaultReminder(e.createdAt) : null;
  const shownDays = days ?? current?.days ?? fallback?.days ?? [];
  const shownTime = time ?? current?.time ?? fallback?.time ?? '';
  const problem = reminderProblem(shownDays, shownTime);
  const draft: Reminder | null = problem ? null : { days: shownDays, time: normalizeTime(shownTime)! };

  async function accept(r: Reminder | null = draft) {
    if (!r || save.isPending) return;
    setDone(null);
    // 권한부터 (거부해도 아래 저장은 진행)
    permission.setStatus(await askPushPermissionOnce().catch(() => 'denied' as const));
    await save.mutateAsync(r);
    setDays(null);
    setTime(null);
    setDone('saved');
  }

  return {
    loading: settings.isPending || experience.isPending,
    loadError: settings.error || experience.error ? errorText(settings.error ?? experience.error) : null,
    retry: () => void Promise.all([settings.refetch(), experience.refetch()]),
    activityName: e?.activityName ?? '',
    // 리마인드는 진행 중 활동에만 (서버도 끝난 활동엔 안 보냄)
    inProgress: e?.status === 'in_progress',
    current,
    currentLabel: current ? reminderLabel(current) : null,
    defaultLabel: fallback ? reminderLabel(fallback) : null,
    days: shownDays,
    time: shownTime,
    toggleDay: (d: number) => setDays(toggleDay(shownDays, d)),
    setTime: (t: string) => setTime(t),
    problem,
    saving: save.isPending,
    saveError: save.error ? errorText(save.error) : null,
    done,
    accept: () => void accept().catch(() => undefined),
    // 저장 완료·경험 상세 제안 상자: 기본 요일·시각 그대로 받기
    acceptDefault: () => void accept(fallback).catch(() => undefined),
    turnOff: () => {
      setDone(null);
      save.mutate(null, { onSuccess: () => setDone('off') });
    },
    permission: permission.status,
    openPhoneSettings,
  };
}
