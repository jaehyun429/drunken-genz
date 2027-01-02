// 화면 머리 (피그마 Header 105:341) — "홈과 상세 화면의 상단 바". type = 피그마 Type. 상태 표시줄 여백은 화면이 넣는다
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';
import { TOUCH_MIN } from '../touch';

const { spacing, radius } = primitive;
const HEIGHT = 56;

export type HeaderAction = { icon: IconName; accessibilityLabel: string; onPress: () => void };
type Props = {
  title: string;
  /** 오른쪽 아이콘 버튼 */
  action?: HeaderAction;
  /** 아이콘 버튼 대신 다른 것(글자 버튼·알림 버튼)을 놓을 때 */
  right?: ReactNode;
};
export type HeaderProps = Props & ({ type: 'home' } | { type?: 'detail'; onBack?: () => void; /** 닫기(×)로 쓰는 전체 화면 — 기록 1단계 */ backIcon?: 'chevron-left' | 'close'; backLabel?: string });

function HeaderIcon({ icon, accessibilityLabel, onPress }: HeaderAction) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TOUCH_MIN,
        height: TOUCH_MIN,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.full,
        // TODO(디자인): M-16 눌림은 임시
        backgroundColor: pressed ? pending.cardPressed : 'transparent',
      })}>
      <Icon name={icon} />
    </Pressable>
  );
}

export function Header(props: HeaderProps) {
  const { title, action, right } = props;
  const home = props.type === 'home';
  const onBack = props.type === 'home' ? undefined : props.onBack;
  const { backIcon = 'chevron-left', backLabel = '뒤로' } = props.type === 'home' ? {} : props;
  return (
    <View
      style={{
        minHeight: HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        gap: home ? spacing[3] : spacing[1],
        // 뒤로가 없는 상세 머리는 홈과 같은 왼쪽 여백
        paddingLeft: onBack ? spacing[2] : spacing[6],
        paddingRight: spacing[3],
        backgroundColor: token.surface.primary,
      }}>
      {onBack ? <HeaderIcon icon={backIcon} accessibilityLabel={backLabel} onPress={onBack} /> : null}
      <Text accessibilityRole="header" numberOfLines={1} style={[home ? typography.textFont.heading3B : typography.textFont.heading4B, { flex: 1, color: token.text.primary }]}>
        {title}
      </Text>
      {right ? <View style={{ alignSelf: 'center' }}>{right}</View> : null}
      {action ? <HeaderIcon {...action} /> : null}
    </View>
  );
}
