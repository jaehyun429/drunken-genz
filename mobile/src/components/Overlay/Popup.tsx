// 가운데 확인 창 (피그마 Popup 105:284) — cancel 이 없으면 Alert, 있으면 Confirm
import { Modal, Text, View } from 'react-native';

import { effect, pending, primitive, token, typography } from '@/theme';

import { ActionRow, type OverlayAction } from './ActionRow';

const { spacing, radius } = primitive;
const WIDTH = 320;

type BodyProps = { title: string; description?: string; confirm: OverlayAction; cancel?: OverlayAction };

// TODO(디자인): M-16 삭제처럼 위험한 확인의 색이 없음 → 지금은 같은 파란 버튼
export function PopupBody({ title, description, confirm, cancel }: BodyProps) {
  return (
    <View
      accessibilityRole="alert"
      style={[effect.elevation[100], { width: WIDTH, maxWidth: '100%', gap: spacing[4], padding: spacing[6], borderRadius: radius[3], backgroundColor: token.surface.primary }]}>
      <View style={{ gap: spacing[2] }}>
        <Text accessibilityRole="header" style={[typography.textFont.heading4B, { color: token.text.primary }]}>{title}</Text>
        {description ? <Text style={[typography.textFont.bodyM, { color: token.text.secondary }]}>{description}</Text> : null}
      </View>
      <ActionRow confirm={confirm} cancel={cancel} />
    </View>
  );
}

/** 안드로이드 뒤로 = 취소 (Alert 면 확인) */
export function Popup({ visible, ...body }: BodyProps & { visible: boolean }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={(body.cancel ?? body.confirm).onPress}>
      <View accessibilityViewIsModal style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing[6], backgroundColor: pending.dim }}>
        <PopupBody {...body} />
      </View>
    </Modal>
  );
}
