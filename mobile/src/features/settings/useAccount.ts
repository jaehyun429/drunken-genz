// /settings/account 로직 (SET-01, POL-40) — 모양과 분리. 로그아웃(확인 창 → 이 기기 push_device 지우고 → signOut) · 계정 삭제
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText, repos } from '@/api';
import { useSession } from '@/auth/session';
import { confirm } from '@/navigation/confirm';
import { useOpenLink } from '@/navigation/useOpenLink';

export function useAccount() {
  const s = useSession();
  const link = useOpenLink();
  const [signingOut, setSigningOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  // 지금은 요청 페이지가 열리고, 서버 API 가 생기면 바로 삭제 → 로그아웃
  async function deleteAccount() {
    setDeleteError(null);
    setDeleting(true);
    try {
      const r = await repos.account.deleteAccount();
      if (r.kind === 'web') link.open(r.url);
      else await s.signOut();
    } catch (e) {
      setDeleteError(errorText(e));
    } finally {
      setDeleting(false);
    }
  }

  return {
    back: () => (router.canGoBack() ? router.back() : router.replace('/settings' as Href)),
    signedIn: s.session,
    email: s.email,
    signOut: () => void signOut(),
    signingOut,
    canDeleteAccount: s.session && repos.account.canDelete,
    deleteAccount: () => void deleteAccount(),
    deleting,
    error: deleteError ?? link.error ?? s.error,
  };
}
