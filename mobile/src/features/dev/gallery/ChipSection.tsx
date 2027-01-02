import { useState } from 'react';

import { Chip, ChipGroup, type ChipType } from '@/components';

import { Group, LONG, noop } from './Group';

const TYPES: ChipType[] = ['blue', 'yellow', 'purple'];

export function ChipSection() {
  const [on, setOn] = useState<string[]>(['무대·음향']);
  return (
    <>
      <Group title="Chip" note="피그마 118:386 · 안 고름 / 고름 × blue·yellow·purple">
        <ChipGroup>
          {TYPES.map((type) => <Chip key={type} label="일정 조율" type={type} onPress={noop} />)}
        </ChipGroup>
        <ChipGroup>
          {TYPES.map((type) => <Chip key={type} label="일정 조율" type={type} selected onPress={noop} />)}
        </ChipGroup>
      </Group>
      <Group title="눌러 보기">
        <ChipGroup>
          {['일정 조율', '무대·음향', '사람 모으기', '예산 관리', '홍보물 만들기'].map((label) => (
            <Chip key={label} label={label} selected={on.includes(label)} onPress={() => setOn((now) => (now.includes(label) ? now.filter((l) => l !== label) : [...now, label]))} />
          ))}
        </ChipGroup>
      </Group>
      <Group title="비활성 · 긴 글자" note="비활성은 임시 — TODO(디자인) M-16">
        <ChipGroup>
          <Chip label="비활성" disabled onPress={noop} />
          <Chip label="고름 + 비활성" selected disabled onPress={noop} />
          <Chip label={LONG} selected onPress={noop} />
        </ChipGroup>
      </Group>
    </>
  );
}
