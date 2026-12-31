// 목록 제목 (피그마 List-Header 111:1576): 아이콘 + 제목 + 설명, 오른쪽에 작은 버튼
import { Text, View } from 'react-native';

import { primitive, token, typography } from '@/theme';

import { Button } from '../Button/Button';
import { Icon, type IconName } from '../Icon/Icon';

const { spacing } = primitive;

type Props = { title: string; description?: string; icon?: IconName; action?: { label: string; onPress: () => void } };

export function ListHeader({ title, description, icon, action }: Props) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing[2], paddingTop: spacing[3], paddingBottom: spacing[1] }}>
      <View style={{ flex: 1, gap: spacing[1] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {icon ? <Icon name={icon} size={32} /> : null}
          <Text accessibilityRole="header" style={[typography.textFont.heading4B, { flexShrink: 1, color: token.text.primary }]}>{title}</Text>
        </View>
        {description ? <Text style={[typography.textFont.bodyM, { color: token.text.secondary }]}>{description}</Text> : null}
      </View>
      {action ? <Button variant="clear" size="small" label={action.label} rightIcon="chevron-right" onPress={action.onPress} /> : null}
    </View>
  );
}
