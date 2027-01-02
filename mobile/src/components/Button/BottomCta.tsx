// 화면 맨 아래 버튼 줄 (피그마 Bottom CTA Single 119:409 · Double 119:417). 보조(Outline)가 왼쪽, 주(Filled)가 오른쪽
// 버튼 높이는 시안대로 40 (줄 전체 48 = 40 + 위아래 4). 누르는 곳은 hitSlop 으로 44
import { View } from 'react-native';

import { primitive } from '@/theme';

import { Button } from './Button';

const { spacing } = primitive;
export const CTA_HEIGHT = 40;

export type CtaAction = { label: string; onPress: () => void; disabled?: boolean; loading?: boolean };
type Props = { primary?: CtaAction; secondary?: CtaAction };

/** 버튼 줄만 (상자·시트 안에서). 한 개만 줘도 됨 */
export function ButtonRow({ primary, secondary }: Props) {
  return (
    <View style={{ flexDirection: 'row', gap: spacing[2] }}>
      {secondary ? <Button variant="outline" size="medium" stretch minHeight={CTA_HEIGHT} {...secondary} /> : null}
      {primary ? <Button variant="filled" size="medium" stretch minHeight={CTA_HEIGHT} {...primary} /> : null}
    </View>
  );
}

export function BottomCta(props: Props) {
  return (
    <View style={{ paddingHorizontal: spacing[4], paddingVertical: spacing[1] }}>
      <ButtonRow {...props} />
    </View>
  );
}
