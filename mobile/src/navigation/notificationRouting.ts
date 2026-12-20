// 알림을 눌렀을 때 화면 이동 (ROUTING 5장 공통). 루트 레이아웃이 한 번 부른다
// - 앱이 켜져 있을 때 누름: 응답 리스너
// - 꺼진 앱이 알림으로 켜짐: 시작 때 마지막 응답 (getLastNotificationResponse)
// - 로그인 전에 누름: 목적지를 기억했다가 가드를 통과하면 이동
// 이동할 주소는 deeplink.ts 한 곳에서 정한다. 웹은 알림 응답이 없어서 아무것도 안 한다
import * as Notifications from 'expo-notifications';
import { router, useRootNavigationState, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { hrefForNotification, type NotificationData } from './deeplink';
import { rememberDestination, takeDestination } from './pendingDestination';

const isNative = Platform.OS !== 'web';

// 앱이 앞에 있을 때 온 알림도 배너로 보여준다
if (isNative) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// 같은 응답을 두 번 처리하지 않게 (리스너와 마지막 응답이 같은 알림일 수 있음)
const handled = new Set<string>();

export function useNotificationRouting(signedIn: boolean): void {
  // 루트 네비게이터가 준비되기 전에는 router 로 이동할 수 없다
  const navReady = !!useRootNavigationState()?.key;
  // 새 목적지가 생겼다는 신호 (목적지 자체는 pendingDestination 에)
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!isNative) return;
    const handle = (response: Notifications.NotificationResponse) => {
      const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (handled.has(key)) return;
      handled.add(key);
      const data = response.notification.request.content.data as NotificationData;
      // TODO(P2-T10): data.notification_id 로 notification.read = true (DB 직접, ROUTING 5장). 로컬 알림은 id 없음
      rememberDestination(hrefForNotification(data));
      Notifications.clearLastNotificationResponse();
      setTick((t) => t + 1);
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) handle(last);
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
  }, []);

  // 로그인돼 있고 네비게이터가 준비됐으면 기억한 목적지로. 로그인 전이면 그대로 두었다가 로그인 뒤에
  useEffect(() => {
    if (!signedIn || !navReady) return;
    const href = takeDestination();
    if (href) router.push(href as Href);
  }, [signedIn, navReady, tick]);
}
