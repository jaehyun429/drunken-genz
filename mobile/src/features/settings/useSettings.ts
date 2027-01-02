// /settings 로직 (N7) — 모양과 분리. 메뉴만: 알림 설정 · 공개 기본값 · 계정 · 약관·처리방침 · 앱 버전. 로그아웃·탈퇴는 계정(useAccount)
import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';

import { policyLinks } from '@/constants/links';
import { useOpenLink } from '@/navigation/useOpenLink';

export function useSettings() {
  const link = useOpenLink();
  return {
    menu: [
      { label: '알림 설정', icon: 'bell' as const, open: () => router.push('/settings/notifications' as Href) },
      { label: '공개 기본값', icon: 'lock' as const, open: () => router.push('/settings/publish-default' as Href) },
      { label: '계정', icon: 'profile' as const, open: () => router.push('/settings/account' as Href) },
    ],
    // 주소가 없으면 빈 목록 → 줄이 안 보임
    policies: policyLinks().map((l) => ({ label: l.label, open: () => link.open(l.url) })),
    linkError: link.error,
    version: Constants.expoConfig?.version ?? '-',
  };
}
