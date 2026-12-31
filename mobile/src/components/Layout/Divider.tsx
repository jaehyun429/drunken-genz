// 구분선 (피그마 Divider 120:548) — "리스트의 항목이나 화면 영역 사이를 구분합니다"
import { View } from 'react-native';

import { token } from '@/theme';

export function Divider() {
  return <View testID="divider" style={{ height: token.border.default.weight, alignSelf: 'stretch', backgroundColor: token.border.default.color }} />;
}
