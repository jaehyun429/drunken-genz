import { useState } from 'react';

import { SearchField, TextArea, TextField } from '@/components';

import { Group, LONG, noop } from './Group';

export function FieldSection() {
  const [name, setName] = useState('');
  const [line, setLine] = useState('');
  const [query, setQuery] = useState('과준');
  return (
    <>
      <Group title="Text Field" note="피그마 118:367 · 기본 / 포커스 / 채움">
        <TextField label="활동명" placeholder="활동명을 입력해 주세요" value="" onChangeText={noop} />
        <TextField label="활동명" placeholder="활동명을 입력해 주세요" value="" forceFocused onChangeText={noop} />
        <TextField label="활동명" value="2026 과준위" onChangeText={noop} />
      </Group>
      <Group title="Text Area" note="피그마 122:2868 · 기본 / 포커스 / 채움">
        <TextArea label="한 줄로 남기기" placeholder="텍스트를 입력해보세요" value="" maxLength={100} onChangeText={noop} />
        <TextArea label="한 줄로 남기기" value="힘들었지만 조교님 덕분에 시상식을 끝까지 마칠 수 있었어" maxLength={100} forceFocused onChangeText={noop} />
        <TextArea label="한 줄로 남기기" value="힘들었지만 조교님 덕분에 시상식을 끝까지 마칠 수 있었어" maxLength={100} onChangeText={noop} />
      </Group>
      <Group title="Search Field" note="피그마 118:332 · 기본 / 포커스 / 채움">
        <SearchField label="공식 활동 찾기" placeholder="활동명이나 학교를 검색해 보세요" value="" onChangeText={noop} />
        <SearchField label="공식 활동 찾기" placeholder="활동명이나 학교를 검색해 보세요" value="" forceFocused onChangeText={noop} />
        <SearchField label="공식 활동 찾기" value={query} onChangeText={setQuery} />
      </Group>
      <Group title="임시 상태" note="TODO(디자인) M-16 · 필수 / 틀림 / 못 고침 / 한 줄 글자 수">
        <TextField label="활동명" required help="2~10자 (이모지도 한 글자)" placeholder="눌러서 써 보기" value={name} maxLength={10} showCount onChangeText={setName} />
        <TextField label="끝나는 달" value="2026.03" error="끝나는 달이 시작보다 빨라요" onChangeText={noop} />
        <TextField label="상태" value="진행 중" disabled onChangeText={noop} />
      </Group>
      <Group title="눌러 보기 · 긴 글자">
        <TextArea label="한 줄로 남기기" placeholder="여러 줄로 써 보기" value={line} maxLength={100} onChangeText={setLine} />
        <TextField value={LONG} accessibilityLabel="긴 글자" onChangeText={noop} />
        <TextArea value={LONG} accessibilityLabel="긴 글자" onChangeText={noop} />
      </Group>
    </>
  );
}
