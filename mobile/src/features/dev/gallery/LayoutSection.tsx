import { useState } from 'react';

import { Divider, LabeledText, ListRow, ProgressStepper, Section, SegmentedControl, Surface, Txt } from '@/components';

import { Group, LONG, noop } from './Group';

export function LayoutSection() {
  const [side, setSide] = useState<'me' | 'open'>('me');
  return (
    <>
      <Group title="Progress Stepper" note="피그마 120:381">
        <ProgressStepper label="기록하기" step={1} />
        <ProgressStepper label="기록하기" step={4} />
        <ProgressStepper label="기록하기" step={7} />
      </Group>
      <Group title="Divider" note="피그마 120:548"><Divider /></Group>
      <Group title="List Row" note="피그마 119:378 · 아래 둘은 고르는 목록 (임시)">
        <ListRow icon="cube" title="2026-1 정보문화학과 과제전" detail="2026.04~06 · 기록 7개" accessibilityLabel="과제전" onPress={noop} />
        <ListRow title="고른 기록" detail="2026.04~06" accessibilityLabel="고른 기록" onPress={noop} selected />
        <ListRow title={LONG} detail={LONG} accessibilityLabel="긴 글자" onPress={noop} selected={false} />
      </Group>
      <Group title="Segmented Control" note="피그마 119:367">
        <SegmentedControl items={[{ key: 'me', label: '나만 보기' }, { key: 'open', label: '공개용' }]} selected={side} onChange={setSide} />
      </Group>
      <Group title="Section · Surface" note="원본 부품 없음 — 글자·색 토큰으로 (M-15)">
        <Section title="활동명" required help="내가 알아볼 수 있는 이름이면 돼요">
          <Surface><LabeledText label="주로 한 일" values={['포스터 제작', '일정 관리']} /></Surface>
          <Surface tone="blue"><Txt>{LONG}</Txt></Surface>
        </Section>
      </Group>
    </>
  );
}
