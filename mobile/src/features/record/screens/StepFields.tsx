// 기록 단계별 입력칸 (P2-T5a). 디자인 없음 — 글자 칸·버튼만. 진짜 화면은 P4 (M4-3)
// 칩은 쉼표로 적는 자유 입력: 피그마 칩 목록이 오면 버튼으로 (TODO(기획), constants/choices.ts)
import { useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';

import { ACTIVITY_TYPES, CONDITION_KEYS, GENRES } from '@/constants/choices';
import { CHIP_NOTE_MAX, DID_CHIPS_MAX, EMOTION_CHIPS_MAX, ONE_LINER_MAX, SITUATION_CHIPS_MAX } from '@/constants/limits';

import type { RecordStep } from '../draft';
import { chipsFromText, cleanChips, type RecordFields } from '../fields';

type Set = <K extends keyof RecordFields>(key: K, value: RecordFields[K]) => void;

const inputStyle = { borderWidth: 1, padding: 6 } as const;

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text>{label}</Text>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} autoCorrect={false} style={inputStyle} />
    </View>
  );
}

// 쉼표 칩 칸: 적는 글자는 따로 들고 있다가 칩 목록만 저장 ("a, " 처럼 쓰는 중인 쉼표가 사라지지 않게)
function ChipsField({ label, value, onChange }: { label: string; value: string[]; onChange: (chips: string[]) => void }) {
  const [text, setText] = useState(value.join(', '));
  return (
    <Field
      label={`${label} — 쉼표로 (지금: ${cleanChips(value).length}개)`}
      value={text}
      placeholder="부스 운영, 일정 관리"
      onChange={(t) => {
        setText(t);
        onChange(chipsFromText(t));
      }}
    />
  );
}

// 고른 칩마다 한 줄 보강
function NotesFields({ chips, notes, onChange }: { chips: string[]; notes: Record<string, string>; onChange: (n: Record<string, string>) => void }) {
  return (
    <>
      {cleanChips(chips).map((c) => (
        <Field key={c} label={`「${c}」 보강 (${CHIP_NOTE_MAX}자, 선택)`} value={notes[c] ?? ''} onChange={(v) => onChange({ ...notes, [c]: v })} />
      ))}
    </>
  );
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Button title={`${selected ? '● ' : '○ '}${label}`} onPress={onPress} />;
}

export function StepFields({ step, f, set }: { step: RecordStep; f: RecordFields; set: Set }) {
  switch (step) {
    case 'activity':
      return (
        <View style={{ gap: 6 }}>
          <Text style={{ fontWeight: 'bold' }}>상태</Text>
          <Choice label="진행 중" selected={f.status === 'in_progress'} onPress={() => set('status', 'in_progress')} />
          <Choice label="끝" selected={f.status === 'done'} onPress={() => set('status', 'done')} />
          <Field label="활동 이름 (2~40자, 필수)" value={f.activityName} onChange={(v) => set('activityName', v)} />
          <Text>공식 활동 검색은 서버(/activities/search)가 붙으면 — 지금은 활동 이름만 저장 (공식 활동 없음)</Text>
        </View>
      );
    case 'genre':
      return (
        <View style={{ gap: 6 }}>
          <Text style={{ fontWeight: 'bold' }}>분야 (필수)</Text>
          {GENRES.map((g) => (
            <Choice key={g} label={g} selected={f.genre === g} onPress={() => set('genre', g)} />
          ))}
          <Text style={{ fontWeight: 'bold' }}>유형 (선택)</Text>
          <Choice label="안 고름" selected={f.type === null} onPress={() => set('type', null)} />
          {ACTIVITY_TYPES.map((t) => (
            <Choice key={t} label={t} selected={f.type === t} onPress={() => set('type', t)} />
          ))}
        </View>
      );
    case 'role':
      return (
        <View style={{ gap: 6 }}>
          <Field label="역할 (2~20자, 필수)" value={f.role} onChange={(v) => set('role', v)} />
          <Field label="시작 달 (YYYY-MM, 필수)" value={f.periodStart} placeholder="2026-03" onChange={(v) => set('periodStart', v)} />
          <Field label="끝 달 (YYYY-MM, 진행 중이면 비워도 됨)" value={f.periodEnd} placeholder="2026-06" onChange={(v) => set('periodEnd', v)} />
          <Field label="장소 (30자, 선택)" value={f.place} onChange={(v) => set('place', v)} />
        </View>
      );
    case 'did':
      return (
        <View style={{ gap: 6 }}>
          <ChipsField label={`주로 한 일 (1~${DID_CHIPS_MAX}개, 필수)`} value={f.didChips} onChange={(v) => set('didChips', v)} />
          <NotesFields chips={f.didChips} notes={f.didNotes} onChange={(v) => set('didNotes', v)} />
        </View>
      );
    case 'conditions':
      return (
        <View style={{ gap: 6 }}>
          <Text>조건 (전부 선택). 값 목록은 TODO(기획)</Text>
          {CONDITION_KEYS.map((k) => (
            <ChipsField key={k} label={k} value={f.conditions[k] ?? []} onChange={(v) => set('conditions', { ...f.conditions, [k]: v })} />
          ))}
        </View>
      );
    case 'feelings':
      return (
        <View style={{ gap: 6 }}>
          <ChipsField label={`상황 (${SITUATION_CHIPS_MAX}개까지)`} value={f.situationChips} onChange={(v) => set('situationChips', v)} />
          <NotesFields chips={f.situationChips} notes={f.situationNotes} onChange={(v) => set('situationNotes', v)} />
          <ChipsField label={`감정 (${EMOTION_CHIPS_MAX}개까지)`} value={f.emotionChips} onChange={(v) => set('emotionChips', v)} />
        </View>
      );
    case 'one-liner':
      return <Field label={`한 줄 (${ONE_LINER_MAX}자, 선택)`} value={f.oneLiner} onChange={(v) => set('oneLiner', v)} />;
  }
}
