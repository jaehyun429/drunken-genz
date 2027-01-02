// 폰 알림 권한 안내 한 줄 (리마인드·알림 설정 공통). 거부 = 설정 열기, 웹 = 폰에서만


import { TextButton, Txt } from '@/components';

import type { PushPermission } from '../permission';

export function PermissionNote({ status, onOpenSettings }: { status: PushPermission | null; onOpenSettings: () => void }) {
  if (status === 'denied')
    return (
      <>
        <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">폰 알림은 꺼져 있어요 — 설정은 저장되고, 알림함에는 쌓여요</Txt>
        <TextButton label="설정 열기" showChevron onPress={onOpenSettings} />
      </>
    );
  if (status === 'unsupported') return <Txt variant="detailM" color="secondary">웹에서는 폰 알림이 오지 않아요 (설정은 저장돼요)</Txt>;
  return null;
}
