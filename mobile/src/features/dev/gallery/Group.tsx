// 갤러리 묶음 하나 (제목 + 설명 + 내용)
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { primitive, token, typography } from '@/theme';

export const LONG = '아주 긴 글자가 들어와도 화면 밖으로 나가거나 겹치지 않는지 보는 칸이에요. 멋쟁이사자처럼 대학 14기 운영진';
export const noop = () => {};

export function Group({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <View style={{ gap: primitive.spacing[2] }}>
      <Text accessibilityRole="header" style={[typography.textFont.heading4B, { color: token.text.primary }]}>{title}</Text>
      {note ? <Text style={[typography.textFont.detailM, { color: token.text.secondary }]}>{note}</Text> : null}
      {children}
    </View>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: primitive.spacing[3] }}>{children}</View>;
}
