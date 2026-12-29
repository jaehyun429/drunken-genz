// 폰 알림 권한 안내 한 줄 (리마인드·알림 설정 공통). 거부 = 설정 열기, 웹 = 폰에서만
import { Text } from 'react-native';

import { Hint, LinkText, WIRE } from '@/ui/wire';

import type { PushPermission } from '../permission';

export function PermissionNote({ status, onOpenSettings }: { status: PushPermission | null; onOpenSettings: () => void }) {
  if (status === 'denied')
    return (
      <>
        <Hint>폰 알림은 꺼져 있어요 — 설정은 저장되고, 알림함에는 쌓여요</Hint>
        <LinkText title="설정 열기 ›" onPress={onOpenSettings} />
      </>
    );
  if (status === 'unsupported') return <Text style={{ fontSize: 13, color: WIRE.sub }}>웹에서는 폰 알림이 오지 않아요 (설정은 저장돼요)</Text>;
  return null;
}
