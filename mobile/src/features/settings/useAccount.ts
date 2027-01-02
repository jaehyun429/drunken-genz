// /settings/account 로직 (SET-01, POL-40) — 모양과 분리. 로그아웃(확인 창 → 이 기기 push_device 지우고 → signOut) · 탈퇴 화면으로
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { repos } from '@/api';
import { useSession } from '@/auth/session';
import { confirm } from '@/navigation/confirm';

export function useAccount() {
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
    back: () => (router.canGoBack() ? router.back() : router.replace('/settings' as Href)),
    signedIn: s.session,
    email: s.email,
    signOut: () => void signOut(),
    signingOut,
    // 탈퇴를 처리할 곳(주소 또는 서버 API)이 없으면 줄을 안 보여줌
    canDeleteAccount: s.session && repos.account.canDelete,
    openDelete: () => router.push('/settings/account/delete' as Href),
    error: s.error,
  };
}
