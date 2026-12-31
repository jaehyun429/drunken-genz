// 질문 카드 (피그마 Question-card 137:2638 · 별은 bookmark 137:2489)
// 왼쪽 색 띠 = 질문 종류. 별 = 담기/해제, ⋯ = 메뉴. 메뉴 자체는 MenuList (Question-card-variant 137:2561)
import { Pressable, Text, View } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';
import { TOUCH_MIN } from '../touch';

const { spacing, radius } = primitive;
const TAG_WIDTH = 50;
const ICON_BUTTON = 32;

const TYPE = {
  try_next: { label: '해볼것', name: '해볼 것', look: pending.chip.selected.yellow },
  imagine: { label: '상상\n해보기', name: '상상해보기', look: pending.chip.selected.purple },
  done: { label: '해봤어요', name: '해봤어요', look: pending.chip.selected.blue },
} as const;
// TODO(디자인): 앱에는 '더 적어보기'(write_more)도 있는데 카드 시안이 없음 (M-14)
export type QuestionCardType = keyof typeof TYPE;

export type QuestionCardProps = {
  type: QuestionCardType;
  text: string;
  memo?: string | null;
  /** 해봤어요일 때 연결된 기록 이름 */
  linkedTitle?: string | null;
  onPress?: () => void;
  saved?: boolean;
  onToggleSaved?: () => void;
  onMenu?: () => void;
};

function IconButton({ name, label, selected, onPress, side }: { name: IconName; label: string; selected?: boolean; onPress: () => void; side: 'left' | 'right' }) {
  const extra = (TOUCH_MIN - ICON_BUTTON) / 2;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      // 별과 ⋯ 가 붙어 있어 서로 겹치지 않게 바깥쪽으로만 넓힘
      hitSlop={{ top: extra, bottom: extra, left: side === 'left' ? extra * 2 : 0, right: side === 'right' ? extra * 2 : 0 }}>
      <Icon name={name} size={32} color={token.icon.secondary} />
    </Pressable>
  );
}

export function QuestionCard({ type, text, memo, linkedTitle, onPress, saved = false, onToggleSaved, onMenu }: QuestionCardProps) {
  const { label, name, look } = TYPE[type];
  const small = [typography.textFont.detailM, { color: token.text.secondary }];
  return (
    <View
      style={{
        flexDirection: 'row',
        overflow: 'hidden',
        borderRadius: radius[2],
        borderWidth: token.border.default.weight,
        borderColor: token.border.default.color,
        backgroundColor: token.card.background,
      }}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: TAG_WIDTH, alignItems: 'center', justifyContent: 'center', backgroundColor: look.background }}>
        <Text numberOfLines={2} style={[typography.textFont.detailB, { textAlign: 'center', color: look.text }]}>{label}</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing[2], padding: spacing[3] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1] }}>
          <Pressable
            accessibilityRole={onPress ? 'button' : 'text'}
            accessibilityLabel={`${name}. ${text}`}
            disabled={!onPress}
            onPress={onPress}
            hitSlop={{ top: spacing[3], bottom: spacing[3] }}
            style={{ flex: 1 }}>
            <Text style={[typography.textFont.bodyB, { color: token.text.primary }]}>{text}</Text>
          </Pressable>
          {onToggleSaved || onMenu ? (
            <View style={{ flexDirection: 'row' }}>
              {onToggleSaved ? <IconButton side="left" name={saved ? 'star' : 'star-outline'} label={saved ? '담기 해제' : '질문 담기'} selected={saved} onPress={onToggleSaved} /> : null}
              {onMenu ? <IconButton side="right" name="meatball" label="질문 메뉴" onPress={onMenu} /> : null}
            </View>
          ) : null}
        </View>
        {type === 'done' && linkedTitle ? <Text style={small}>{`연결된 기록 | ${linkedTitle}`}</Text> : null}
        {type !== 'done' && memo ? (
          <>
            <View style={{ height: token.border.default.weight, backgroundColor: token.border.default.color }} />
            <Text style={small}>{memo}</Text>
          </>
        ) : null}
      </View>
    </View>
  );
}
