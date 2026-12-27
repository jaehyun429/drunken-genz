// 기록 단계별 입력칸 (P2-T5a·T5a-2). 디자인 없음 — 글자 칸·버튼만. 진짜 화면은 P4 (M4-3)
// 칩은 고르기 (지은님 목록, constants/choices.ts). 직접 입력은 감정·기타 분야의 상황만 (나머지는 TODO(기획))
import { useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';

import {
  ACTIVITY_TYPES,
  CONDITION_KEYS,
  EMOTION_CHIPS,
  GENRES,
  didChipsFor,
  situationChipsFor,
  situationIsFreeInput,
} from '@/constants/choices';
import { CHIP_NOTE_MAX, DID_CHIPS_MAX, DID_CHIPS_MIN, EMOTION_CHIPS_MAX, ONE_LINER_MAX, SITUATION_CHIPS_MAX } from '@/constants/limits';

import type { RecordStep } from '../draft';
import { chipsFromText, cleanChips, toggleChip, withGenre, type RecordFields } from '../fields';

type Set = <K extends keyof RecordFields>(key: K, value: RecordFields[K]) => void;
type SetAll = (fields: RecordFields) => void;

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

// 칩 고르기: 누르면 넣고 빼기, max 개가 차면 더 안 들어감
function ChipPicker({ title, options, selected, max, onChange }: { title: string; options: readonly string[]; selected: string[]; max: number; onChange: (v: string[]) => void }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: 'bold' }}>
        {title} — {selected.length}/{max}
      </Text>
      {options.map((c) => (
        <Choice key={c} label={c} selected={selected.includes(c)} onPress={() => onChange(toggleChip(selected, c, max))} />
      ))}
      {/* 목록 밖 칩(예전 자유 입력·다른 분야): 버튼이 없으면 뺄 방법이 없어 저장이 막힌 채로 남는다 → 빼기만 되게 보여줌 */}
      {selected
        .filter((c) => !options.includes(c))
        .map((c) => (
          <Choice key={`out-${c}`} label={`${c} (목록 밖 — 눌러서 빼기)`} selected onPress={() => onChange(selected.filter((x) => x !== c))} />
        ))}
    </View>
  );
}

export function StepFields({ step, f, set, setAll }: { step: RecordStep; f: RecordFields; set: Set; setAll: SetAll }) {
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
          <Text>분야를 바꾸면 그 분야에 없는 한 일·상황 칩은 빠짐</Text>
          {GENRES.map((g) => (
            <Choice key={g} label={g} selected={f.genre === g} onPress={() => setAll(withGenre(f, g))} />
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
          {f.genre ? (
            <ChipPicker
              title={`주로 한 일 (${DID_CHIPS_MIN}~${DID_CHIPS_MAX}개, 필수 · 공통 + ${f.genre})`}
              options={didChipsFor(f.genre)}
              selected={f.didChips}
              max={DID_CHIPS_MAX}
              onChange={(v) => set('didChips', v)}
            />
          ) : (
            <Text>분야를 먼저 고르면 칩이 나옴 (2단계)</Text>
          )}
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
          {!f.genre ? (
            <Text>상황: 분야를 먼저 고르면 칩이 나옴 (2단계)</Text>
          ) : situationIsFreeInput(f.genre) ? (
            <ChipsField label={`상황 — ${f.genre}는 직접 입력 (${SITUATION_CHIPS_MAX}개까지)`} value={f.situationChips} onChange={(v) => set('situationChips', v)} />
          ) : (
            <ChipPicker
              title={`상황 (${SITUATION_CHIPS_MAX}개까지, 선택 · ${f.genre})`}
              options={situationChipsFor(f.genre)}
              selected={f.situationChips}
              max={SITUATION_CHIPS_MAX}
              onChange={(v) => set('situationChips', v)}
            />
          )}
          <NotesFields chips={f.situationChips} notes={f.situationNotes} onChange={(v) => set('situationNotes', v)} />
          <EmotionPicker selected={f.emotionChips} onChange={(v) => set('emotionChips', v)} />
        </View>
      );
    case 'one-liner':
      return <Field label={`한 줄 (${ONE_LINER_MAX}자, 선택)`} value={f.oneLiner} onChange={(v) => set('oneLiner', v)} />;
  }
}

// 감정: 목록에서 고르기 + 직접 입력 (합쳐서 EMOTION_CHIPS_MAX 개까지). 직접 입력 값도 emotion_chips 에 글자 그대로
// TODO(기획): 직접 입력한 감정을 custom_chips 로 따로 둘지 (DB 에 칸은 있음)
function EmotionPicker({ selected, onChange }: { selected: string[]; onChange: (v: string[]) => void }) {
  const listed = selected.filter((c) => (EMOTION_CHIPS as readonly string[]).includes(c));
  const typed = selected.filter((c) => !(EMOTION_CHIPS as readonly string[]).includes(c));
  return (
    <View style={{ gap: 4 }}>
      <ChipPicker
        title={`감정 (${EMOTION_CHIPS_MAX}개까지, 선택 — 직접 입력 포함)`}
        options={EMOTION_CHIPS}
        selected={selected}
        max={EMOTION_CHIPS_MAX}
        onChange={onChange}
      />
      <ChipsField
        label="감정 직접 입력 (쉼표)"
        value={typed}
        onChange={(v) => onChange([...listed, ...v].slice(0, EMOTION_CHIPS_MAX))}
      />
    </View>
  );
}
