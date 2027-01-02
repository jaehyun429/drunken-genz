// 안내 상자 (피그마 Inline Notice 120:542) — "기록과 공개 설정의 조건을 입력 또는 상세 영역 아래에 설명합니다"
// 에러는 여기 말고 입력칸의 error 나 Result 로
import { Text, View } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';

const { spacing, radius } = primitive;

export function InlineNotice({ text, icon, tone = 'default' }: { text: string; icon?: IconName; tone?: 'default' | 'warning' }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing[2], padding: spacing[3], borderRadius: radius[2], borderWidth: token.border.default.weight, borderColor: tone === 'warning' ? pending.noticeWarning.border : token.border.default.color, backgroundColor: tone === 'warning' ? pending.noticeWarning.background : token.surface.primary }}>
      {icon ? <Icon name={icon} /> : null}
      <Text style={[typography.textFont.bodyM, { flex: 1, color: token.text.primary }]}>{text}</Text>
    </View>
  );
}
