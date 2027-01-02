// 아래 시트 (피그마 bottom-sheet 137:1625 — 홈 시안이 쓰는 쪽). 버튼 줄만 Bottom Sheet 105:262 에서 가져옴 (M-15)
// SheetPanel = 모양만 (홈처럼 화면에 붙어 있을 때), BottomSheet = 어두운 막 + 닫기까지
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { effect, pending, primitive, token, typography } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';
import { ActionRow, type OverlayAction } from './ActionRow';

const { spacing, radius } = primitive;
const GRABBER = { width: 56, height: 4 };

export type SheetColor = keyof typeof pending.sheet;
type PanelProps = {
  title: string;
  icon?: IconName;
  description?: string;
  color?: SheetColor;
  confirm?: OverlayAction;
  cancel?: OverlayAction;
  children?: ReactNode;
};

export function SheetPanel({ title, icon, description, color = 'default', confirm, cancel, children }: PanelProps) {
  const look = pending.sheet[color];
  return (
    <SafeAreaView
      edges={['bottom']}
      style={[
        effect.elevation[200],
        {
          flexShrink: 1,
          gap: spacing[2],
          paddingTop: spacing[3],
          paddingBottom: spacing[7],
          paddingHorizontal: spacing[5],
          borderTopLeftRadius: radius[3],
          borderTopRightRadius: radius[3],
          backgroundColor: look.to,
        },
        color === 'default' ? null : { backgroundImage: `linear-gradient(to bottom, ${look.from}, ${look.to})` },
      ]}>
      <View style={{ ...GRABBER, alignSelf: 'center', borderRadius: radius.full, backgroundColor: look.grabber }} />
      <View style={{ gap: spacing[1], paddingTop: spacing[3], paddingBottom: spacing[1] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {icon ? <Icon name={icon} size={32} /> : null}
          <Text accessibilityRole="header" style={[typography.textFont.heading4B, { flexShrink: 1, color: token.text.primary }]}>{title}</Text>
        </View>
        {description ? <Text style={[typography.textFont.bodyM, { color: token.text.secondary }]}>{description}</Text> : null}
      </View>
      {children ? (
        <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: spacing[2] }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : null}
      {confirm ? <ActionRow confirm={confirm} cancel={cancel} /> : null}
    </SafeAreaView>
  );
}

// TODO(디자인): M-16 막 색(pending.dim)·열리는 움직임은 임시
export function BottomSheet({ visible, onClose, ...panel }: PanelProps & { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View accessibilityViewIsModal style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: pending.dim }} />
        <View style={{ maxHeight: '85%' }}>
          <SheetPanel {...panel} />
        </View>
      </View>
    </Modal>
  );
}
