// /settings/account/delete 로직 (SET-01a, POL-40) — 모양과 분리. 사라지는 것 안내를 본 뒤 탈퇴
// 지금은 요청 웹 페이지가 열리고(로그아웃 안 함), 서버 API 가 생기면 바로 삭제 → 로그아웃 (repos.account 구현만 바꿈, B-28)
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText, repos } from '@/api';
import { useSession } from '@/auth/session';
import { useOpenLink } from '@/navigation/useOpenLink';

export function useDeleteAccount() {
  const s = useSession();
  const link = useOpenLink();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function deleteAccount() {
    if (deleting) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      const r = await repos.account.deleteAccount();
      if (r.kind === 'web') link.open(r.url);
      else await s.signOut(); // 성공하면 가드가 (auth) 로 보냄
    } catch (e) {
      setDeleteError(errorText(e));
    } finally {
      setDeleting(false);
    }
  }

  return {
    back: () => (router.canGoBack() ? router.back() : router.replace('/settings/account' as Href)),
    // 주소로 바로 들어왔을 때도 막음
    available: s.session && repos.account.canDelete,
    opensWeb: repos.account.opensWeb,
    openExport: () => router.push('/export' as Href),
    deleteAccount,
    deleting,
    error: deleteError ?? link.error ?? s.error,
  };
}
