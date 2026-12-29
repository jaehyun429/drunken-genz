// 앱 푸시 권한 (CLAUDE.md 11장: 맥락 있을 때만, 앱 켜자마자 묻지 않음). 지금 묻는 곳 = 리마인드 '받기' (REC-07a-④·09-④)
// - 처음 한 번만 실제로 묻는다 (폰에 '물어봤음' 표시). 그 뒤엔 묻지 않고 "폰 알림은 꺼져 있어요 · 설정 열기"
// - 안드로이드는 채널을 먼저 만들어야 권한 창이 뜸 (requestNotificationPermission 안에서)
// - 허용 직후 쓰다 만 기록 2일째 알림을 다시 예약 (권한이 없어 예약 못 했던 것)
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import { rescheduleDraftReminder } from '@/features/record/draftReminder';
import { requestNotificationPermission } from '@/navigation/androidChannels';

export type PushPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

const ASKED_KEY = 'push-permission-asked';

export async function pushPermissionStatus(): Promise<PushPermission> {
  if (Platform.OS === 'web') return 'unsupported';
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  return p.status === 'undetermined' && p.canAskAgain ? 'undetermined' : 'denied';
}

async function askedBefore(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ASKED_KEY)) === '1';
  } catch {
    return false;
  }
}

// 리마인드 '받기' 때 부른다. 이미 허용 → 그대로, 처음 → 묻기, 물어본 적 있음·다시 못 물음 → denied
export async function askPushPermissionOnce(): Promise<PushPermission> {
  const now = await pushPermissionStatus();
  if (now === 'granted' || now === 'unsupported') return now;
  const p = await Notifications.getPermissionsAsync();
  if ((await askedBefore()) || !p.canAskAgain) return 'denied';
  try {
    await AsyncStorage.setItem(ASKED_KEY, '1');
  } catch {
    // 폰 저장소를 못 써도 묻기는 진행 (다음에 한 번 더 물을 수 있음)
  }
  const granted = await requestNotificationPermission();
  if (granted) rescheduleDraftReminder();
  return granted ? 'granted' : 'denied';
}

export function openPhoneSettings(): void {
  void Linking.openSettings();
}

// 화면용: 지금 권한. 폰 설정에서 돌아오면(포그라운드) 다시 읽음
export function usePushPermission() {
  const [status, setStatus] = useState<PushPermission | null>(null);
  const refresh = useCallback(() => {
    void pushPermissionStatus().then(setStatus).catch(() => setStatus('unsupported'));
  }, []);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);
  return { status, setStatus, refresh };
}
