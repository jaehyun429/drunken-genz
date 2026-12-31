// 보관소 블록 카드. layout: list = 리스트 줄 (피그마 block-modal-list 146:2204), floating = 3D 탑 옆에 뜨는 카드 (block-modal-3d 140:4296)
// draft = 쓰다 만 기록 (갈색 블록 + 이어서 작성하기)
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { effect, pending, primitive, token, typography } from '@/theme';

import { Button } from '../Button/Button';
import { Icon, type IconName } from '../Icon/Icon';
import { touchSlop } from '../touch';
import { CardIconButton } from './CardIconButton';

const { spacing, radius } = primitive;
const ICON = 32;
const TAIL = { half: 20, height: 25 };

export type BlockCardProps = {
  layout?: 'list' | 'floating';
  title: string;
  draft?: boolean;
  /** 공식 활동 표시 */
  approved?: boolean;
  badges?: ReactNode;
  metadata?: string;
  questionCount?: number;
  onPressQuestions?: () => void;
  onMenu?: () => void;
  /** 저장한 기록: 자세히 보기 / 쓰다 만 기록: 이어서 작성하기 */
  onPress: () => void;
};

export function BlockCard({ layout = 'list', title, draft = false, approved = false, badges, metadata, questionCount, onPressQuestions, onMenu, onPress }: BlockCardProps) {
  const floating = layout === 'floating';
  const draftRow = draft && !floating;
  const heading = (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: ICON, marginRight: onMenu && !draftRow ? ICON + spacing[1] : 0 }}>
      <Icon name="cube" size={ICON} color={draft ? pending.block.draftIcon : pending.block.savedIcon} />
      <Text style={[floating ? typography.textFont.heading3B : typography.textFont.heading4B, { flexShrink: 1, color: token.text.primary }]}>{title}</Text>
      {approved ? <Icon name="badge" size={ICON} color={token.icon.brand} /> : null}
    </View>
  );
  const badgeRow = badges ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1] }}>{badges}</View> : null;
  const meta = metadata ? <Text style={[typography.textFont.bodyM, { color: token.text.secondary }]}>{metadata}</Text> : null;
  const questions =
    questionCount === undefined ? null : (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`이 경험에서 나온 질문 ${questionCount}개`}
        disabled={!onPressQuestions}
        onPress={onPressQuestions}
        hitSlop={touchSlop(typography.textFont.bodyB.lineHeight)}
        style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' }}>
        <Text style={[typography.textFont.bodyB, { color: token.text.secondary }]}>{`이 경험에서 나온 질문 (${questionCount})`}</Text>
        <Icon name="chevron-right" color={token.icon.secondary} />
      </Pressable>
    );

  return (
    <View
      style={[
        effect.elevation[200],
        { gap: spacing[2], padding: spacing[4], borderRadius: radius[2], backgroundColor: draftRow ? pending.block.draftBackground : token.blockModal.background },
        floating ? { paddingBottom: spacing[3] } : null,
      ]}>
      {floating ? <Tail /> : null}
      {draftRow ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1] }}>
          <View style={{ flex: 1 }}>{heading}</View>
          <View style={{ alignSelf: 'center' }}>
            <Button variant="clear" size="small" label="이어서 작성하기" rightIcon="chevron-right" onPress={onPress} />
          </View>
        </View>
      ) : floating ? (
        <>
          <View style={{ gap: spacing[1] }}>
            {heading}
            {badgeRow}
          </View>
          {draft ? <Text style={[typography.textFont.bodyB, { color: token.text.brand }]}>완성되지 않은 경험이에요</Text> : questions}
          {draft ? null : meta}
          <View style={{ flexDirection: 'row' }}>
            <Button stretch size="medium" variant={draft ? 'filled' : 'outline'} label={draft ? '이어서 작성하기' : '자세히 보기'} onPress={onPress} />
          </View>
        </>
      ) : (
        <>
          <Pressable accessibilityRole="button" onPress={onPress} style={{ gap: spacing[2] }}>
            <View style={{ gap: spacing[1] }}>
              {heading}
              {badgeRow}
            </View>
            {meta}
          </Pressable>
          {questions}
        </>
      )}
      {onMenu && !draftRow ? (
        <View style={{ position: 'absolute', top: spacing[4], right: spacing[4] }}>
          <CardIconButton side="right" name="meatball" label={`${title} 메뉴`} onPress={onMenu} />
        </View>
      ) : null}
    </View>
  );
}

// 위쪽 꼬리(말풍선 세모). 피그마는 끝이 살짝 둥긂
function Tail() {
  return (
    <View
      style={{
        position: 'absolute',
        top: -TAIL.height,
        alignSelf: 'center',
        borderLeftWidth: TAIL.half,
        borderRightWidth: TAIL.half,
        borderBottomWidth: TAIL.height,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: token.blockModal.background,
      }}
    />
  );
}

const SLIDE = [
  { key: 'edit', icon: 'pen', label: '수정' },
  { key: 'pin', icon: 'pin', label: '고정' },
  { key: 'remove', icon: 'trash', label: '삭제' },
] as const satisfies readonly { key: string; icon: IconName; label: string }[];

/** 리스트 줄을 왼쪽으로 밀면 나오는 동그란 버튼 셋 (146:4027). 미는 동작은 화면에서 */
export function SlideButtons({ pinned = false, onPress }: { pinned?: boolean; onPress: (key: (typeof SLIDE)[number]['key']) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: spacing[2] }}>
      {SLIDE.map(({ key, icon, label }) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityLabel={key === 'pin' && pinned ? '고정 풀기' : label}
          onPress={() => onPress(key)}
          style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: pending.block.slide[key] }}>
          <Icon name={icon} size={32} color={token.icon.contrast} />
        </Pressable>
      ))}
    </View>
  );
}
