// 이 기기의 push_device 행 (CLAUDE.md 11장, 재현 db/001). 기기 id 는 앱이 처음 한 번 만들어 폰에 둔다
// 지금(1차)은 로그아웃 때 지우는 코드만 — 토큰 받기·upsert 는 2차 빌드(T10b, EAS projectId·FCM) 때
import AsyncStorage from '@react-native-async-storage/async-storage';
import { uuid } from 'expo-modules-core';

import { repos } from '@/api';

const KEY = 'push-device-id';

// 폰마다 하나. 앱을 지우면 새로 생김 (그때 옛 행은 서버가 DeviceNotRegistered 로 지움)
export async function thisDeviceId(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return saved;
    const id = uuid.v4();
    await AsyncStorage.setItem(KEY, id);
    return id;
  } catch {
    return 'unknown-device';
  }
}

// 로그아웃 직전. 실패해도 로그아웃은 막지 않음 (남은 토큰은 서버가 정리 — DeviceNotRegistered)
export async function forgetThisDevice(userId: string): Promise<void> {
  try {
    await repos.settings.removeDevice({ userId, deviceId: await thisDeviceId() });
  } catch (e) {
    if (__DEV__) console.warn('[푸시] 로그아웃 때 push_device 지우기 실패 — 로그아웃은 계속', e);
  }
}
