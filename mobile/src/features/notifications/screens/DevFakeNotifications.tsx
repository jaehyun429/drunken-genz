// 개발용 "가짜 알림 보내기" (ROADMAP P1-T7a) — 알림함(InboxScreen) 아래 __DEV__ 에서만 보임 (N4 부터)
// 폰: 로컬 알림을 바로 띄운다 → 누르면 진짜 알림처럼 notificationRouting 이 이동 (Expo Go 에서 리스너 경로 확인)
// 웹: 알림 응답이 없어서 누른 것처럼 바로 이동
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { Stack, TextButton, Txt } from '@/components';
import { scheduledDraftReminderAt } from '@/features/record/draftReminder';
import { channelForType, requestNotificationPermission } from '@/navigation/androidChannels';
import { hrefForNotification, type NotificationData } from '@/navigation/deeplink';
import { MOCK_ID } from '@/navigation/screens';

// 서버가 보내는 모양 그대로 (jaehyun/notification 브랜치의 푸시 data)
const FAKES: { label: string; data: NotificationData }[] = [
  { label: 'new_question', data: { type: 'new_question', payload: { experience_id: MOCK_ID.card, qa_id: MOCK_ID.qa } } },
  { label: 'answer', data: { type: 'answer', payload: { experience_id: MOCK_ID.card, qa_id: MOCK_ID.qa } } },
  { label: 'related_found (2개)', data: { type: 'related_found', payload: { question_ids: [MOCK_ID.question, 'q-2'] } } },
  { label: 'reminder', data: { type: 'reminder', payload: { experience_id: MOCK_ID.experience } } },
  { label: 'draft (로컬)', data: { type: 'draft', payload: {} } },
  { label: 'helpful', data: { type: 'helpful', payload: { experience_id: MOCK_ID.card, qa_id: MOCK_ID.qa } } },
  { label: 'activity_new', data: { type: 'activity_new', payload: { activity_id: 'act-1', activity_name: '대학 축제 운영' } } },
  { label: '모르는 종류', data: { type: 'brand_new_type', payload: {} } },
];

// delaySeconds 가 있으면 그만큼 뒤에 (앱을 완전히 끈 뒤 알림을 눌러 여는 확인용, P1-T7b)
async function sendFake(data: NotificationData, delaySeconds?: number) {
  if (Platform.OS === 'web') {
    router.push(hrefForNotification(data) as Href);
    return;
  }
  // 개발용 버튼이라 여기서는 바로 권한을 묻는다 (실제 앱은 첫 기록 저장 직후, CLAUDE.md 11장)
  if (!(await requestNotificationPermission())) return;
  const channel = channelForType(data.type);
  await Notifications.scheduleNotificationAsync({
    content: { title: '가짜 알림', body: data.type ?? '', data: { notification_id: `fake-${Date.now()}`, ...data } },
    // 모르는 종류는 'default'(기타) 채널 — 서버 푸시와 같은 규칙 (androidChannels.ts)
    trigger: delaySeconds
      ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: delaySeconds, channelId: channel }
      : { channelId: channel },
  });
}

export function DevFakeNotifications() {
  const [draftAt, setDraftAt] = useState<string | null | undefined>(undefined);
  return (
    <Stack gap={2}>
      <Txt variant="detailB" color="secondary">개발용 · 가짜 알림 보내기 ({Platform.OS === 'web' ? '웹: 누른 것처럼 바로 이동' : '알림이 뜨면 눌러 보기'})</Txt>
      {FAKES.map((f, i) => (
        <TextButton key={`${i}-${f.label}`} size="small" label={`가짜 알림: ${f.label}`} onPress={() => void sendFake(f.data)} />
      ))}
      {Platform.OS !== 'web' ? <TextButton size="small" label="10초 뒤 가짜 알림: new_question (예약 후 앱을 끄고 누르기)" onPress={() => void sendFake(FAKES[0].data, 10)} /> : null}
      <TextButton size="small" label="'쓰다 만 기록' 알림 예약 확인" onPress={() => void scheduledDraftReminderAt().then((at) => setDraftAt(at))} />
      {draftAt !== undefined ? <Txt variant="detailM">예약: {draftAt ?? '없음 (draft 없음·권한 없음·웹)'}</Txt> : null}
    </Stack>
  );
}
