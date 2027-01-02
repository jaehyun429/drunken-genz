// 시트·확인 창 아래 버튼 줄 (오른쪽 정렬, 피그마 105:268 · 105:301)
import { View } from 'react-native';

import { primitive } from '@/theme';

import { Button } from '../Button/Button';

export type OverlayAction = { label: string; onPress: () => void; disabled?: boolean; loading?: boolean };

export function ActionRow({ confirm, cancel }: { confirm: OverlayAction; cancel?: OverlayAction }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: primitive.spacing[2] }}>
      {cancel ? <Button variant="clear" size="medium" {...cancel} /> : null}
      <Button size="medium" {...confirm} />
    </View>
  );
}
