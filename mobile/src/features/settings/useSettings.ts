// /settings 로직 (N7) — 모양과 분리. 알림 설정으로 가기 · 로그아웃(확인 창 → 이 기기 push_device 지우고 → signOut) · 앱 정보
import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { useSession } from '@/auth/session';
import { confirm } from '@/navigation/confirm';

export function useSettings() {
  const s = useSession();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    const ok = await confirm({ title: '로그아웃할까요?', message: '쓰다 만 기록은 이 폰에 남아요', ok: '로그아웃', cancel: '취소' });
    if (!ok) return;
    setSigningOut(true);
    try {
      await s.signOut(); // 성공하면 가드가 (auth) 로 보냄
    } finally {
      setSigningOut(false);
    }
  }

  return {
    openNotifications: () => router.push('/settings/notifications' as Href),
    signOut: () => void signOut(),
    signingOut,
    signedIn: s.session,
    error: s.error,
    version: Constants.expoConfig?.version ?? '-',
  };
}
