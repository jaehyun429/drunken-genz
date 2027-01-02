import { useState } from 'react';

import { Checkbox, Radio, Toggle, ToggleRow, ViewToggle, type ViewMode } from '@/components';

import { Group, LONG, noop, Row } from './Group';

export function SelectionSection() {
  const [checked, setChecked] = useState(true);
  const [scope, setScope] = useState('나만 보기');
  const [alarm, setAlarm] = useState(true);
  const [mode, setMode] = useState<ViewMode>('3d');
  return (
    <>
      <Group title="Checkbox" note="피그마 118:393">
        <Row>
          <Checkbox label="과제전 시상식 준비" selected={!checked} onPress={() => setChecked(!checked)} />
          <Checkbox label="과제전 시상식 준비" selected={checked} onPress={() => setChecked(!checked)} />
        </Row>
      </Group>
      <Group title="Radio" note="피그마 118:402">
        <Row>
          {['나만 보기', '익명 공개', '프로필 공개'].map((label) => <Radio key={label} label={label} selected={scope === label} onPress={() => setScope(label)} />)}
        </Row>
      </Group>
      <Group title="Toggle" note="피그마 116:2523 · 줄 배치는 Switch 118:410 (M-15)">
        <Row>
          <Toggle accessibilityLabel="끔" value={false} onChange={noop} />
          <Toggle accessibilityLabel="켬" value onChange={noop} />
        </Row>
        <ToggleRow label="기록 알림 받기" value={alarm} onChange={setAlarm} />
        <ToggleRow label="기록 알림 받기" value={!alarm} onChange={(v) => setAlarm(!v)} />
      </Group>
      <Group title="view-toggle" note="피그마 70:4092">
        <Row>
          <ViewToggle value={mode} onChange={setMode} />
          <ViewToggle value={mode === '3d' ? 'list' : '3d'} onChange={noop} />
        </Row>
      </Group>
      <Group title="비활성 · 설명 · 긴 글자" note="임시 — TODO(디자인) M-16">
        <Checkbox label="비활성" disabled onPress={noop} />
        <Checkbox label="고름 + 비활성" selected disabled onPress={noop} />
        <Radio label="고름 + 비활성" selected disabled onPress={noop} />
        <Radio label="익명으로 공개" sub="이름 대신 '서울 소재 대학'처럼 넓게 보여요" onPress={noop} />
        <ToggleRow label="방해 금지" sub="밤 10시부터 아침 8시까지" value disabled onChange={noop} />
        <Checkbox label={LONG} selected onPress={noop} />
        <ToggleRow label={LONG} value onChange={noop} />
      </Group>
    </>
  );
}
