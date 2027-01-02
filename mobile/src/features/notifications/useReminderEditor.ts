// 활동별 리마인드 로직 (REC-07a-④·REC-09-④, /settings/reminder/[experienceId]) — 모양과 분리 (ROADMAP 2.9)
// 순서 (명세): 요일·시간 고르기 → 받기 → 앱 푸시 권한 (처음 한 번) → 저장. 권한을 거부해도 저장은 함 (서버 알림함·배지엔 쌓임)
import { useState } from 'react';

import { errorText } from '@/api';
import { useMyExperience } from '@/features/archive/hooks';
import type { Reminder } from '@/models';

import { useNotificationSettings, useSetReminder } from './hooks';
import { askPushPermissionOnce, openPhoneSettings, usePushPermission } from './permission';
import { defaultReminder, normalizeTime, reminderLabel, reminderProblem, timeLabel, toggleDay } from './reminder';

export function useReminderEditor(experienceId: string) {
  const settings = useNotificationSettings();
  const experience = useMyExperience(experienceId);
  const permission = usePushPermission();
  const save = useSetReminder(experienceId);
  const [days, setDays] = useState<number[] | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [on, setOn] = useState<boolean | null>(null);
  const [done, setDone] = useState(false);

  const e = experience.data;
  const current = settings.data?.reminders[experienceId] ?? null;
  const fallback = e ? defaultReminder(e.createdAt) : null;
  const shownDays = days ?? current?.days ?? fallback?.days ?? [];
  const shownTime = time ?? current?.time ?? fallback?.time ?? '';
  const shownOn = on ?? !!current;
  const timeProblem = reminderProblem(shownDays, shownTime);
  const draft: Reminder | null = timeProblem ? null : { days: shownDays, time: normalizeTime(shownTime)! };

  async function accept(r: Reminder | null) {
    if (!r || save.isPending) return;
    setDone(false);
    // 권한부터 (거부해도 아래 저장은 진행)
    permission.setStatus(await askPushPermissionOnce().catch(() => 'denied' as const));
    await save.mutateAsync(r);
    setDays(null);
    setTime(null);
    setOn(null);
    setDone(true);
  }

  // 시트의 '저장' (NOTI-02a). 켬 = 요일·시간 저장, 끔 = 이 활동만 지움. 바꿀 게 없으면 그냥 닫음
  async function saveSheet(close: () => void) {
    if (save.isPending) return;
    if (shownOn) {
      if (!draft) return;
      await accept(draft);
    } else if (current) await save.mutateAsync(null);
    close();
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
    on: shownOn,
    setOn: (v: boolean) => setOn(v),
    // 꺼져 있을 때 요일·시간을 만지면 받겠다는 뜻이라 같이 켬
    toggleDay: (d: number) => (setDays(toggleDay(shownDays, d)), setOn(true)),
    setTime: (t: string) => (setTime(t), setOn(true)),
    // "오후 9:00" (적은 시간이 맞을 때만)
    timeText: normalizeTime(shownTime) ? timeLabel(normalizeTime(shownTime)!) : null,
    problem: shownOn ? timeProblem : null,
    saving: save.isPending,
    saveError: save.error ? errorText(save.error) : null,
    done,
    save: (close: () => void) => void saveSheet(close).catch(() => undefined), // 실패 문구는 saveError
    // 저장 완료·경험 상세 제안 상자: 기본 요일·시각 그대로 받기
    acceptDefault: () => void accept(fallback).catch(() => undefined),
    permission: permission.status,
    openPhoneSettings,
  };
}
