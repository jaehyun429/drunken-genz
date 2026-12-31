// 빈 상태·에러 안내 (피그마 Result 120:509) — "관련 경험 없음과 활동 검색 실패에 사용하는 상태 안내"
import { Text, View } from 'react-native';

import { primitive, token, typography } from '@/theme';

import { Button } from '../Button/Button';
import { Icon, type IconName } from '../Icon/Icon';

const { spacing, radius, color } = primitive;
const CIRCLE = 44;

export type ResultProps = {
  type?: 'empty' | 'error';
  title: string;
  description?: string;
  /** 안 주면 empty 는 폴더, error 는 돋보기 (피그마 그림 그대로) */
  icon?: IconName;
  /** 에러면 보통 { label: '다시 시도' } */
  action?: { label: string; onPress: () => void; loading?: boolean };
};

export function Result({ type = 'empty', title, description, icon, action }: ResultProps) {
  return (
    <View
      accessibilityLiveRegion={type === 'error' ? 'polite' : 'none'}
      style={{ alignItems: 'center', gap: spacing[3], padding: spacing[5], borderRadius: radius[2], borderWidth: token.border.default.weight, borderColor: token.border.default.color, backgroundColor: token.surface.primary }}>
      <View style={{ width: CIRCLE, height: CIRCLE, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: color.blue[100] }}>
        <Icon name={icon ?? (type === 'error' ? 'search' : 'folder')} />
      </View>
      <Text accessibilityRole="header" style={[typography.textFont.heading4B, { textAlign: 'center', color: token.text.primary }]}>{title}</Text>
      {description ? <Text style={[typography.textFont.bodyM, { textAlign: 'center', color: token.text.primary }]}>{description}</Text> : null}
      {action ? (
        <View>
          <Button size="medium" label={action.label} loading={action.loading} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}
