// 경험 카드 (피그마 Experience-card 105:326) — "보관소에서 완료한 경험과 작성 중인 기록을 보여주는 카드"
// draftStatus 가 있으면 피그마 Type=Draft (배지 대신 파란 안내 글)
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { Icon } from '../Icon/Icon';

const { spacing, radius } = primitive;

export type ExperienceCardProps = {
  title: string;
  /** 제목 아래 한 줄. 예) 팀장 · 대면 */
  status?: string;
  badges?: ReactNode;
  /** 쓰다 만 기록일 때 안내. 예) 완성되지 않은 기록이에요 */
  draftStatus?: string;
  metadata?: string;
  onPress: () => void;
  accessibilityLabel?: string;
};

export function ExperienceCard({ title, status, badges, draftStatus, metadata, onPress, accessibilityLabel }: ExperienceCardProps) {
  const small = [typography.textFont.detailM, { color: token.text.secondary }];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
        borderRadius: radius[2],
        borderWidth: token.border.default.weight,
        borderColor: token.border.default.color,
        // TODO(디자인): M-16 눌림은 임시
        backgroundColor: pressed ? pending.cardPressed : token.surface.primary,
      })}>
      <View style={{ flex: 1, gap: spacing[1] }}>
        <Text style={[typography.textFont.bodyB, { color: token.text.primary }]}>{title}</Text>
        {draftStatus ? (
          <Text style={[typography.textFont.detailB, { color: token.text.brand }]}>{draftStatus}</Text>
        ) : (
          <>
            {status ? <Text style={small}>{status}</Text> : null}
            {badges ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1] }}>{badges}</View> : null}
          </>
        )}
        {metadata ? <Text style={small}>{metadata}</Text> : null}
      </View>
      <Icon name="chevron-right" color={token.icon.secondary} />
    </Pressable>
  );
}
