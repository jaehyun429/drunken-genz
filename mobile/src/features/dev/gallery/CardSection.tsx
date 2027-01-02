import { useState } from 'react';

import { Badge, ExperienceCard, GenreBadge, QuestionCard, StatusBadge, VisibilityBadge, type BadgeColor } from '@/components';
import { GENRES } from '@/constants/choices';

import { Group, LONG, noop, Row } from './Group';

const COLORS: BadgeColor[] = ['brown', 'blue', 'red', 'yellow', 'purple', 'neutral'];

export function BadgeSection() {
  return (
    <>
      <Group title="Badge" note="피그마 113:1837 · fill / weak × medium / small">
        {(['medium', 'small'] as const).map((size) => (['fill', 'weak'] as const).map((type) => (
          <Row key={size + type}>{COLORS.map((color) => <Badge key={color} label="Text" color={color} type={type} size={size} />)}</Row>
        )))}
      </Group>
      <Group title="상태 · 공개 범위" note="피그마 150:608 · 150:627 ('시작'은 없앤 상태라 뺌)">
        {(['medium', 'small'] as const).map((size) => (
          <Row key={size}>
            <StatusBadge value="in_progress" size={size} />
            <StatusBadge value="done" size={size} />
            {['private', 'anonymous', 'profile'].map((v) => <VisibilityBadge key={v} value={v} size={size} />)}
          </Row>
        ))}
      </Group>
      <Group title="분야" note="피그마 150:646 · 마지막은 모르는 분야">
        {(['medium', 'small'] as const).map((size) => <Row key={size}>{[...GENRES, '새 분야'].map((g) => <GenreBadge key={g} value={g} size={size} />)}</Row>)}
        <Badge label={LONG} />
      </Group>
    </>
  );
}

export function CardSection() {
  const [saved, setSaved] = useState(true);
  const save = { saved, onToggleSaved: () => setSaved(!saved), onMenu: noop, onPress: noop };
  return (
    <>
      <Group title="Experience-card" note="피그마 105:326 · Saved / Draft">
        <ExperienceCard title="학과 과제전 행사기획팀 운영" status="팀장 · 대면" badges={<><Badge label="진행 중" size="small" /><Badge label="프로젝트" size="small" /></>} metadata="마지막 작성 · 2025.10–12" onPress={noop} />
        <ExperienceCard title="학습 튜터링" draftStatus="완성되지 않은 기록이에요" metadata="마지막 작성 · 2일 전" onPress={noop} />
      </Group>
      <Group title="Question-card" note="피그마 137:2638 · 해볼것 / 상상해보기 / 해봤어요">
        <QuestionCard type="try_next" text="[question-text]" memo="[memo-content]" {...save} />
        <QuestionCard type="imagine" text="[question-text]" memo="[memo-content]" {...save} />
        <QuestionCard type="done" text="[question-text]" linkedTitle="[memo-content]" />
      </Group>
      <Group title="메모 없음 · 안 담음 · 긴 글자">
        <QuestionCard type="try_next" text="메모가 없는 질문" saved={false} onToggleSaved={noop} onMenu={noop} />
        <QuestionCard type="imagine" text={LONG} memo={LONG} {...save} />
        <ExperienceCard title={LONG} status={LONG} badges={<><StatusBadge value="done" size="small" /><VisibilityBadge value="anonymous" size="small" /><GenreBadge value="디자인·콘텐츠" size="small" /></>} metadata="2025.10" onPress={noop} />
      </Group>
    </>
  );
}
