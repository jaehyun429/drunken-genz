// 화면 맨 아래 버튼 줄 (피그마 Bottom CTA Single 119:409 · Double 119:417). 보조(Outline)가 왼쪽, 주(Filled)가 오른쪽
// 피그마는 높이를 40 으로 눌러 놓음 — 앱은 누르는 곳 44 를 지키려고 Medium 의 위아래를 touchSlop 으로 넓힌다
import { View } from 'react-native';

import { primitive } from '@/theme';

import { Button } from './Button';

const { spacing } = primitive;

export type CtaAction = { label: string; onPress: () => void; disabled?: boolean; loading?: boolean };

export function BottomCta({ primary, secondary }: { primary: CtaAction; secondary?: CtaAction }) {
  return (
    <View style={{ flexDirection: 'row', gap: spacing[2], paddingHorizontal: spacing[4], paddingVertical: spacing[1] }}>
      {secondary ? <Button variant="outline" size="medium" stretch {...secondary} /> : null}
      <Button variant="filled" size="medium" stretch {...primary} />
    </View>
  );
}
