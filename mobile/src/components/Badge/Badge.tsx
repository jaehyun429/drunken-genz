// 배지 (피그마 Badge 113:1837) — 못 누르는 작은 표시. color·type(fill·weak)·size 는 피그마 이름 그대로
import { Text, View } from 'react-native';

import type { Genre } from '@/constants/choices';
import type { Visibility } from '@/models/publish';
import { primitive, token, typography } from '@/theme';

const { spacing, radius, color: c } = primitive;

// 배지 색은 피그마도 원재료(primitive) 색을 바로 쓴다
const COLOR = {
  brown: { fill: c.brown[300], weak: c.brown[100], weakText: c.brown[300] },
  blue: { fill: c.blue[400], weak: c.blue[200], weakText: c.blue[400] },
  red: { fill: c.red[400], weak: c.red[100], weakText: c.red[400] },
  yellow: { fill: c.yellow[300], weak: c.yellow[100], weakText: c.yellow[300] },
  purple: { fill: c.purple[300], weak: c.purple[100], weakText: c.purple[300] },
  neutral: { fill: c.neutral[400], weak: c.neutral[200], weakText: token.text.secondary },
} as const;

const SIZE = {
  medium: { font: typography.textFont.detailB, box: { paddingHorizontal: spacing[3], paddingVertical: spacing[1], borderRadius: radius.full } },
  small: { font: typography.buttonFont.tiny, box: { paddingHorizontal: spacing[2], paddingVertical: spacing.half, borderRadius: radius[1] } },
} as const;

export type BadgeColor = keyof typeof COLOR;
type Fixed = readonly [label: string, color: BadgeColor, type: 'fill' | 'weak'];
type Size = { size?: keyof typeof SIZE };
export type BadgeProps = { label: string; color?: BadgeColor; type?: 'fill' | 'weak' } & Size;

export function Badge({ label, color = 'neutral', type = 'fill', size = 'medium' }: BadgeProps) {
  const look = COLOR[color];
  return (
    <View style={[SIZE[size].box, { alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: look[type] }]}>
      <Text style={[SIZE[size].font, { color: type === 'fill' ? token.text.contrast : look.weakText }]}>{label}</Text>
    </View>
  );
}

// ── 글자와 색이 정해진 배지 셋 (피그마 150:608 · 150:627 · 150:646)
const STATUS = {
  // 피그마의 '시작'은 11/03 회의에서 없앤 상태라 만들지 않음 (M-14)
  in_progress: ['진행 중', 'blue', 'weak'],
  done: ['끝', 'blue', 'fill'],
} as const satisfies Record<string, Fixed>;

const VISIBILITY: Record<Visibility, Fixed> = {
  private: ['나만 보기', 'neutral', 'weak'],
  anonymous: ['익명 공개', 'purple', 'weak'],
  profile: ['프로필 공개', 'purple', 'fill'],
};

const GENRE: Record<Genre, BadgeColor> = {
  '행사 운영': 'yellow',
  '개발·IT': 'blue',
  '디자인·콘텐츠': 'purple',
  '음악·공연': 'red',
  '연구·실험': 'blue',
  '교육·멘토링': 'brown',
  '경영·마케팅': 'yellow',
  '서비스·응대': 'brown',
  기타: 'neutral',
};

const fixed = ([label, color, type]: Fixed, size: Size['size']) => <Badge label={label} color={color} type={type} size={size} />;

export const StatusBadge = ({ value, size }: { value: keyof typeof STATUS } & Size) => fixed(STATUS[value], size);

// 모르는 공개 범위가 오면 '나만 보기' (옛 화면과 같은 기본 처리)
export const VisibilityBadge = ({ value, size }: { value: string } & Size) => fixed(VISIBILITY[value as Visibility] ?? VISIBILITY.private, size);

// 모르는 분야가 오면 글자는 그대로, 색만 회색 (enum 추가에 안 깨지게)
export const GenreBadge = ({ value, size }: { value: string } & Size) => <Badge label={value} color={GENRE[value as Genre] ?? 'neutral'} type="weak" size={size} />;
