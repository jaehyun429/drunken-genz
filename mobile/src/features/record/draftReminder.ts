// "쓰다 만 기록 있어요" 로컬 알림 (CLAUDE.md 6장, ROUTING 5장 draft). 서버에 안 올리고 폰이 예약한다
// - 새 기록 draft 에 내용이 생기거나 바뀌면: 마지막 입력 + 2일 뒤로 다시 예약
// - draft 가 지워지면(저장·새로 쓰기·만료): 취소
// 수정 모드는 폰에 안 남기므로 알림도 없다
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { DRAFT_REMINDER_DAYS } from '@/constants/limits';
import { channelForType } from '@/navigation/androidChannels';

import { hasContent } from './draft';
import { useDraftStore } from './draftStore';

const ID = 'draft-reminder';
const DAY_MS = 24 * 60 * 60 * 1000;

async function schedule(savedAt: number) {
  // TODO(기획): 알림 권한은 첫 기록 저장 직후에 묻는 게 원칙(CLAUDE.md 11장)이라, 첫 기록을 쓰다 만 사람은
  // 아직 권한이 없어 이 알림을 못 받는다. 권한이 없으면 묻지 않고 예약하지 않는다
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;
  const at = savedAt + DRAFT_REMINDER_DAYS * DAY_MS;
  await Notifications.cancelScheduledNotificationAsync(ID);
  if (at <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { body: '쓰다 만 기록이 있어요', data: { type: 'draft', payload: {} } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: channelForType('draft') },
  });
}

function cancel() {
  void Notifications.cancelScheduledNotificationAsync(ID);
}

// 루트 레이아웃에서 한 번. draft 가 바뀔 때마다 예약을 맞춘다
export function useDraftReminderSync(): void {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    return useDraftStore.subscribe((state, prev) => {
      const now = state.newDraft;
      const before = prev.newDraft;
      if (!hasContent(now)) {
        if (hasContent(before)) cancel();
        return;
      }
      // 내용이 바뀐 때만 (단계만 옮기거나 폰 저장소에서 불러온 것은 마지막 입력 시각이 그대로라 다시 안 잡음)
      if (now.savedAt !== before?.savedAt) void schedule(now.savedAt);
    });
  }, []);
}

// 개발용: 예약돼 있는지 보기 (알림함 stub)
export async function scheduledDraftReminderAt(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const mine = all.find((n) => n.identifier === ID);
  if (!mine) return null;
  const trigger = mine.trigger as { value?: number; date?: number } | null;
  const at = trigger?.value ?? trigger?.date;
  return at ? new Date(at).toLocaleString() : '예약됨';
}
