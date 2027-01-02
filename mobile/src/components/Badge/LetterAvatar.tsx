// 익명 닉네임 동그라미 (Q&A 질문자). 색·글자는 닉네임에서 계산한 값. 시안 없음 (임시, M-16)
import { Text, View } from 'react-native';

import { primitive, token, typography } from '@/theme';

const SIZE = 28;

export function LetterAvatar({ letter, color }: { letter: string; color: string }) {
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: SIZE, height: SIZE, borderRadius: primitive.radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: color }}>
      <Text style={[typography.textFont.detailB, { color: token.text.primary }]}>{letter}</Text>
    </View>
  );
}
