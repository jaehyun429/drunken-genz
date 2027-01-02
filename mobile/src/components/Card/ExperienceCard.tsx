// 경험 카드 (피그마 Experience-card 105:326) — "보관소에서 완료한 경험과 작성 중인 기록을 보여주는 카드"
// draftStatus 가 있으면 피그마 Type=Draft (배지 대신 파란 안내 글)
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { TextButton } from '../Button/TextButton';
import { Icon } from '../Icon/Icon';
import { CardIconButton } from './CardIconButton';

const { spacing, radius } = primitive;

export type ExperienceCardProps = {
  title: string;
  /** 제목 아래 한 줄. 예) 팀장 · 대면 */
  status?: string;
  badges?: ReactNode;
  /** 쓰다 만 기록일 때 안내. 예) 완성되지 않은 기록이에요 */
  draftStatus?: string;
  metadata?: string;
  /** 본인이 쓴 한 줄 (남의 경험 카드, 임시 M-16) */
  quote?: string | null;
  onPress: () => void;
  accessibilityLabel?: string;
  /** 있으면 › 대신 ⋯ (피그마 카드엔 없음 — 보관소 리스트의 메뉴, M-14 ④) */
  onMenu?: () => void;
  /** 카드 아래 글자 버튼. 예) 이 경험에서 나온 질문 3 */
  link?: { label: string; onPress: () => void };
};

export function ExperienceCard({ title, status, badges, draftStatus, metadata, quote, onPress, accessibilityLabel, onMenu, link }: ExperienceCardProps) {
  const small = [typography.textFont.detailM, { color: token.text.secondary }];
  const box = { borderRadius: radius[2], borderWidth: token.border.default.weight, borderColor: token.border.default.color } as const;
  const split = !!(onMenu || link);
  const body = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        split ? { flex: 1 } : box,
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing[3],
          paddingHorizontal: spacing[4],
          paddingVertical: spacing[3],
          // TODO(디자인): M-16 눌림은 임시
          backgroundColor: pressed ? pending.cardPressed : token.surface.primary,
        },
      ]}>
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
        {quote ? <Text style={[typography.textFont.bodyM, { color: token.text.primary }]}>{quote}</Text> : null}
        {metadata ? <Text style={small}>{metadata}</Text> : null}
      </View>
      {onMenu ? null : <Icon name="chevron-right" color={token.icon.secondary} />}
    </Pressable>
  );
  if (!split) return body;
  // 메뉴·글자 버튼은 카드 몸통과 형제로 (버튼 안에 버튼이면 스크린리더가 못 고름)
  return (
    <View style={[box, { overflow: 'hidden', backgroundColor: token.surface.primary }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        {body}
        {onMenu ? (
          <View style={{ paddingTop: spacing[2], paddingRight: spacing[3] }}>
            <CardIconButton side="right" name="meatball" label={`${title} 메뉴`} onPress={onMenu} />
          </View>
        ) : null}
      </View>
      {link ? (
        <View style={{ paddingHorizontal: spacing[4], paddingBottom: spacing[1] }}>
          <TextButton size="small" showChevron label={link.label} onPress={link.onPress} />
        </View>
      ) : null}
    </View>
  );
}
