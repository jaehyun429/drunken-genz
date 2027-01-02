// /settings 로직 (N7) — 모양과 분리. 알림 설정으로 가기 · 약관·처리방침 열기 · 로그아웃(확인 창 → 이 기기 push_device 지우고 → signOut) · 앱 정보
import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText, repos } from '@/api';
import { useSession } from '@/auth/session';
import { policyLinks } from '@/constants/links';
import { confirm } from '@/navigation/confirm';
import { useOpenLink } from '@/navigation/useOpenLink';

export function useSettings() {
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

  // 계정 삭제: 지금은 요청 페이지가 열리고, 서버 API 가 생기면 바로 삭제 → 로그아웃
  // TODO(기획): 앱 안에서 바로 삭제로 바뀌면 확인 창 문구 (무엇이 지워지는지) 필요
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
    openNotifications: () => router.push('/settings/notifications' as Href),
    // 주소가 없으면 빈 목록 → 줄이 안 보임
    policies: policyLinks().map((l) => ({ label: l.label, open: () => link.open(l.url) })),
    linkError: link.error,
    canDeleteAccount: s.session && repos.account.canDelete,
    deleteAccount: () => void deleteAccount(),
    deleting,
    deleteError,
    signOut: () => void signOut(),
    signingOut,
    signedIn: s.session,
    error: s.error,
    version: Constants.expoConfig?.version ?? '-',
  };
}
