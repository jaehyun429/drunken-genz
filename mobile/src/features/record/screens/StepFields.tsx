// 기록 단계별 입력칸 — 지은님 프로토타입 REC-01~07 (12/27) 모양을 와이어프레임 부품(wire.tsx)으로. 진짜 디자인은 P3·P4
// 칩 목록은 constants/choices.ts 한 곳. 검사·계산은 fields.ts 순수 함수 (fields.test.ts)
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  ACTIVITY_TYPES,
  CONDITION_KEYS,
  CONDITION_LABELS,
  CONDITION_VALUES,
  COMMON_DID_CHIPS,
  DID_CHIPS_BY_GENRE,
  EMOTION_CHIPS,
  GENRES,
  ONE_LINER_TEMPLATES,
  situationChipsFor,
  situationIsFreeInput,
  type Genre,
  type OneLinerTemplate,
} from '@/constants/choices';
import {
  ACTIVITY_NAME_MAX,
  CHIP_NOTE_MAX,
  CUSTOM_CHIP_MAX,
  CUSTOM_CHIP_MIN,
  DID_CHIPS_MAX,
  EMOTION_CHIPS_MAX,
  OFFICIAL_PERIOD_MAX,
  OFFICIAL_PERIOD_MIN,
  ONE_LINER_MAX,
  PLACE_MAX,
  ROLE_MAX,
  SITUATION_CHIPS_MAX,
} from '@/constants/limits';
import { useMyExperiences } from '@/features/archive/hooks';
import type { ActivitySearchItem } from '@/models';
import { confirm } from '@/navigation/confirm';

import type { RecordStep } from '../draft';
import {
  chipsLostByGenre,
  cleanChips,
  customOnly,
  displayMonth,
  normalizeMonth,
  oneLinerFromTemplate,
  PERIOD_END_BEFORE_START,
  toggleChip,
  validateForSave,
  withGenre,
  type RecordFields,
} from '../fields';
import { useActivityPage } from '@/features/activity/hooks';
import { useActivitySearch } from '../hooks';
import { useDirectChip } from '../useDirectChip';

import { Chip, ChipWrap, Field, Hint, Panel, Section, SubLabel, Toast, WIRE } from '@/ui/wire';

type Set = <K extends keyof RecordFields>(key: K, value: RecordFields[K]) => void;
type SetAll = (fields: RecordFields) => void;
// 화면에만 쓰는 draft 칸 (DB 에 안 감): 고른 공식 활동의 이름·분야·유형 — 태그와 분야 추천에 씀
export type OfficialPick = { name: string; genre: string | null; type: string | null };
export const OFFICIAL_PICK_KEY = '__officialPick';

type Props = {
  step: RecordStep;
  f: RecordFields;
  set: Set;
  setAll: SetAll;
  official: OfficialPick | null;
  setOfficial: (pick: OfficialPick | null) => void;
};

// TODO(기획): 안내 문구 전부 프로토타입 글자 그대로 (임시)
const DID_LIMIT_TOAST = `주로 한 일 ${DID_CHIPS_MAX}개까지 고를 수 있어요. 나머지는 한 줄로 적어도 돼요`;
const TWO_LIMIT_TOAST = `${SITUATION_CHIPS_MAX}개까지 고를 수 있어요`;

export function StepFields(props: Props) {
  switch (props.step) {
    case 'activity':
      return <ActivityStep {...props} />;
    case 'genre':
      return <GenreStep {...props} />;
    case 'role':
      return <RoleStep {...props} />;
    case 'did':
      return <DidStep {...props} />;
    case 'conditions':
      return <ConditionsStep {...props} />;
    case 'feelings':
      return <FeelingsStep {...props} />;
    case 'one-liner':
      return <OneLinerStep {...props} />;
  }
}

// ── REC-01 활동 찾기 ──
function ActivityStep({ f, set, setAll, official, setOfficial }: Props) {
  const nameProblem = f.activityName ? validateForSave(f).find((p) => p.field === 'activityName') : undefined;
  return (
    <View style={{ gap: 24 }}>
      <Text style={{ color: WIRE.sub }}>필수 항목만 적어도 저장돼요. 나머지는 나중에 채울 수 있어요.</Text>
      <Section title="상태" required help="진행 중이면 회차별로 짧게 여러 번 기록할 수 있어요">
        <ChipWrap>
          {/* 진행 중이면 끝 달이 없어짐 (REC-01-①, REC-03-②) */}
          <Chip label="진행 중" selected={f.status === 'in_progress'} onPress={() => setAll({ ...f, status: 'in_progress', periodEnd: '' })} />
          <Chip label="끝" selected={f.status === 'done'} onPress={() => set('status', 'done')} />
        </ChipWrap>
      </Section>
      <Section title="활동명" required help="내가 알아볼 수 있는 이름이면 돼요">
        <Field
          value={f.activityName}
          onChangeText={(v) => set('activityName', v)}
          placeholder="예) 학과 과제전 준비위원회"
          maxLength={ACTIVITY_NAME_MAX + 10}
          invalid={!!nameProblem}
        />
        {nameProblem ? <Hint>{nameProblem.reason}</Hint> : null}
      </Section>
      <Section title="공식 활동 찾기 (선택)" help="같은 활동을 한 사람의 경험과 이어져요. 줄임말로도 찾을 수 있어요">
        <OfficialActivitySearch f={f} set={set} official={official} setOfficial={setOfficial} />
      </Section>
    </View>
  );
}

function OfficialActivitySearch({ f, set, official, setOfficial }: Pick<Props, 'f' | 'set' | 'official' | 'setOfficial'>) {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  // 0.3초 기다렸다가 (CLAUDE.md 6장). 2글자 미만이면 훅이 안 부름
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  const search = useActivitySearch(debounced);
  const looked = useActivityPage(official ? '' : (f.officialActivityId ?? ''));
  const typing = q.trim() !== debounced;

  if (f.officialActivityId) {
    // 이름을 모를 때(예전 기록 수정 등)는 id 로 활동 페이지를 읽어 이름만 씀 (Claude 안 부름)
    return (
      <Panel>
        <Text style={{ fontWeight: '600', color: WIRE.ink }}>공식 활동: {official?.name ?? looked.data?.activity.name ?? '연결됨'}</Text>
        <Text style={{ color: WIRE.sub, fontSize: 13 }}>내 활동명은 그대로예요</Text>
        <SubLabel>기수 (선택, {OFFICIAL_PERIOD_MIN}~{OFFICIAL_PERIOD_MAX})</SubLabel>
        <Field
          value={f.officialPeriod === null ? '' : String(f.officialPeriod)}
          keyboardType="number-pad"
          placeholder="예) 13"
          maxLength={2}
          onChangeText={(v) => {
            const n = parseInt(v.replace(/\D/g, ''), 10);
            set('officialPeriod', Number.isNaN(n) ? null : n);
          }}
        />
        <Chip
          label="연결 끊기"
          onPress={() => {
            set('officialActivityId', null);
            set('officialPeriod', null);
            setOfficial(null);
          }}
        />
      </Panel>
    );
  }

  const pick = (item: ActivitySearchItem) => {
    set('officialActivityId', item.id);
    setOfficial({ name: item.name, genre: item.genre, type: item.type });
    setQ('');
  };
  const ready = debounced.replace(/\s+/g, '').length >= 2;
  return (
    <View style={{ gap: 8 }}>
      <Field value={q} onChangeText={setQ} placeholder="⌕ 활동 이름으로 검색" />
      {!ready || typing ? null : search.isFetching ? (
        // 로딩: 목록 자리에 스켈레톤 3줄 (REC-01a-③)
        <Panel>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ height: 36, borderRadius: 6, backgroundColor: '#E2E2E6' }} />
          ))}
        </Panel>
      ) : search.isError ? (
        <Panel>
          <Text style={{ color: WIRE.ink }}>검색에 실패했어요</Text>
          <ChipWrap>
            <Chip label="다시 시도" onPress={() => void search.refetch()} />
            <Chip label="건너뛰기" onPress={() => setQ('')} />
          </ChipWrap>
        </Panel>
      ) : search.data ? (
        <View style={{ borderWidth: 1, borderColor: WIRE.line, borderRadius: 8 }}>
          {search.data.map((item) => (
            <Pressable key={item.id} accessibilityRole="button" onPress={() => pick(item)} style={{ padding: 14, gap: 2 }}>
              <Text style={{ fontSize: 16, color: WIRE.ink }}>
                <Highlight text={item.name} q={debounced} />
              </Text>
              {/* 기록 수가 5개 미만이면 서버가 null → 숨김 (익명 정책) */}
              <Text style={{ fontSize: 13, color: WIRE.sub }}>{[item.organizer, item.recordCount !== null ? `기록 ${item.recordCount}개` : null].filter(Boolean).join(' · ')}</Text>
            </Pressable>
          ))}
          {/* 프로토타입의 "+ 목록에 없어요 · 새 활동으로 등록"(REC-01c)은 만들지 않음 — 사용자 등록 기능 없음 (루트 CLAUDE.md 6장, 11/18) */}
          <Text style={{ padding: 14, fontSize: 13, color: WIRE.sub }}>
            {search.data.length ? '목록에 없으면 활동명만 쓰고 넘어가도 돼요' : '찾는 활동이 없어요. 활동명만 쓰고 넘어가도 돼요'}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// 입력과 맞는 글자는 굵게 (REC-01a-①). 띄어쓰기·초성 일치는 서버가 찾지만 굵게는 그대로 맞는 부분만
function Highlight({ text, q }: { text: string; q: string }) {
  const i = q ? text.indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <Text style={{ fontWeight: '700' }}>{text.slice(i, i + q.length)}</Text>
      {text.slice(i + q.length)}
    </>
  );
}

// ── REC-02 분류 ──
function GenreStep({ f, set, setAll, official }: Props) {
  const recommended = official?.genre && (GENRES as readonly string[]).includes(official.genre) ? (official.genre as Genre) : null;
  const choose = async (g: Genre) => {
    const lost = chipsLostByGenre(f, g);
    // 이미 고른 분야별 칩이 빠지면 확인 (REC-02-①)
    if (lost.length) {
      const ok = await confirm({ title: '분야를 바꿀까요?', message: `고른 칩이 빠져요: ${lost.join(', ')}`, ok: '바꾸기', cancel: '취소' });
      if (!ok) return;
    }
    setAll(withGenre(f, g));
  };
  return (
    <View style={{ gap: 24 }}>
      <Section title="분야" required help="고른 분야에 맞는 버블이 다음 단계에 나와요">
        {recommended ? (
          // 추천은 보여주기만, 자동 선택 안 함 (REC-02-①). 지금은 공식 활동의 분야만 — 활동명으로 추천(AI)은 후순위 (CLAUDE.md 13장)
          <Pressable
            accessibilityRole="button"
            onPress={() => void choose(recommended)}
            style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: WIRE.ink, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={{ fontSize: 13, color: WIRE.ink }}>공식 활동으로 찾은 추천 · {recommended}</Text>
          </Pressable>
        ) : null}
        <ChipWrap>
          {GENRES.map((g) => (
            <Chip key={g} label={g} selected={f.genre === g} onPress={() => void choose(g)} />
          ))}
        </ChipWrap>
        <Text style={{ fontSize: 13, color: WIRE.sub }}>모르겠으면 &apos;기타&apos; → 공통 칩만 나와요</Text>
      </Section>
      <Section title="유형 (선택)" help="분야와 별개로, 어떤 자리에서 한 활동인지">
        <ChipWrap>
          {ACTIVITY_TYPES.map((t) => (
            // 다시 누르면 해제
            <Chip key={t} label={t} selected={f.type === t} onPress={() => set('type', f.type === t ? null : t)} />
          ))}
        </ChipWrap>
      </Section>
    </View>
  );
}

// ── REC-03 역할·기간·장소 ──
function RoleStep({ f, set }: Props) {
  const recentRoles = useRecentRoles(f.role);
  const endProblem = f.periodEnd ? validateForSave(f).find((p) => p.field === 'periodEnd') : undefined;
  const startProblem = f.periodStart ? validateForSave(f).find((p) => p.field === 'periodStart') : undefined;
  return (
    <View style={{ gap: 24 }}>
      <Section title="내 역할" required help="나를 소개하듯 짧게 적어요">
        <Field value={f.role} onChangeText={(v) => set('role', v)} placeholder="예) 시상식 준비 담당" maxLength={ROLE_MAX + 5} />
        {recentRoles.length ? (
          <ChipWrap>
            <Text style={{ fontSize: 13, color: WIRE.sub, alignSelf: 'center' }}>최근 쓴 역할</Text>
            {recentRoles.map((r) => (
              <Chip key={r} label={r} onPress={() => set('role', r)} />
            ))}
          </ChipWrap>
        ) : null}
      </Section>
      <Section title="기간" required help="월 단위로 적어요">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Field
              value={displayMonth(f.periodStart)}
              onChangeText={(v) => set('periodStart', normalizeMonth(v))}
              placeholder="2026.05"
              keyboardType="numbers-and-punctuation"
              invalid={!!startProblem}
            />
          </View>
          <Text style={{ color: WIRE.ink }}>~</Text>
          <View style={{ flex: 1 }}>
            {f.status === 'in_progress' ? (
              <Field value="진행 중" editable={false} />
            ) : (
              <Field
                value={displayMonth(f.periodEnd)}
                onChangeText={(v) => set('periodEnd', normalizeMonth(v))}
                placeholder="2026.06"
                keyboardType="numbers-and-punctuation"
                invalid={!!endProblem}
              />
            )}
          </View>
        </View>
        {startProblem ? <Hint>시작 달은 2026.05 처럼 적어요</Hint> : null}
        {endProblem ? <Hint>{endProblem.reason === PERIOD_END_BEFORE_START ? PERIOD_END_BEFORE_START : '끝 달은 2026.06 처럼 적어요'}</Hint> : null}
      </Section>
      <Section title="장소 (선택)">
        <Field value={f.place} onChangeText={(v) => set('place', v)} placeholder="예) 학교 강의실" maxLength={PLACE_MAX + 5} />
      </Section>
    </View>
  );
}

// 최근에 쓴 역할 (내 경험 최신순 첫 쪽에서, 겹치지 않게 3개). REC-03-①
function useRecentRoles(current: string): string[] {
  const list = useMyExperiences();
  const roles = (list.data?.pages[0]?.items ?? []).map((e) => e.role.trim()).filter(Boolean);
  return [...new Set(roles)].filter((r) => r !== current.trim()).slice(0, 3);
}

// ── REC-04 주로 한 일 ──
function DidStep({ f, set, setAll }: Props) {
  const [toastKey, setToastKey] = useState(0);
  const custom = customOnly(f);
  const total = cleanChips(f.didChips).length + custom.length;
  const listed = f.genre ? [...COMMON_DID_CHIPS, ...DID_CHIPS_BY_GENRE[f.genre]] : [];
  const legacy = f.didChips.filter((c) => !listed.includes(c));
  const press = (chip: string) => {
    if (!f.didChips.includes(chip) && total >= DID_CHIPS_MAX) {
      setToastKey((k) => k + 1); // 4개째 (REC-04-①)
      return;
    }
    set('didChips', toggleChip(f.didChips, chip, DID_CHIPS_MAX));
  };
  const selected = [...f.didChips, ...custom];
  return (
    <View style={{ gap: 20 }}>
      <Section title="이 활동에서 주로 한 일" required help={`가장 많이 한 일 ${DID_CHIPS_MAX}개까지 골라요`}>
        {!f.genre ? (
          <Hint>분야를 먼저 골라 주세요 (2단계)</Hint>
        ) : (
          <>
            <SubLabel>공통</SubLabel>
            <ChipWrap>
              {COMMON_DID_CHIPS.map((c) => (
                <Chip key={c} label={c} selected={f.didChips.includes(c)} onPress={() => press(c)} />
              ))}
            </ChipWrap>
            <SubLabel>{f.genre}</SubLabel>
            <ChipWrap>
              {DID_CHIPS_BY_GENRE[f.genre].map((c) => (
                <Chip key={c} label={c} selected={f.didChips.includes(c)} onPress={() => press(c)} />
              ))}
              {custom.map((c) => (
                <Chip key={`custom-${c}`} label={c} selected onPress={() => set('customChips', f.customChips.filter((x) => x !== c))} />
              ))}
              <DirectInput
                full={total >= DID_CHIPS_MAX}
                onFull={() => setToastKey((k) => k + 1)}
                onAdd={(c) => (listed.includes(c) ? press(c) : set('customChips', cleanChips([...f.customChips, c])))}
              />
            </ChipWrap>
            {/* 예전 자유 입력·다른 분야 칩: 빼기만 되게 (없으면 저장이 막힌 채로 남음) */}
            {legacy.length ? (
              <ChipWrap>
                {legacy.map((c) => (
                  <Chip key={`legacy-${c}`} label={`${c} (목록 밖 — 눌러서 빼기)`} selected onPress={() => set('didChips', f.didChips.filter((x) => x !== c))} />
                ))}
              </ChipWrap>
            ) : null}
          </>
        )}
      </Section>
      {cleanChips(selected).map((c) => (
        <Panel key={`note-${c}`}>
          <Text style={{ fontWeight: '600', color: WIRE.ink }}>{c} — 한 줄만 더 (선택)</Text>
          <Field
            value={f.didNotes[c] ?? ''}
            onChangeText={(v) => setAll({ ...f, didNotes: { ...f.didNotes, [c]: v } })}
            placeholder="예) 수상자를 확인하려고 교수님과 조교님께 연락했어"
            maxLength={CHIP_NOTE_MAX}
          />
        </Panel>
      ))}
      {custom.length && !f.didChips.length ? <Hint>직접 입력만으로는 저장이 안 돼요 — 목록에서 1개 이상 골라 주세요</Hint> : null}
      <Toast text={DID_LIMIT_TOAST} showKey={toastKey} />
    </View>
  );
}

// "+ 직접 입력" 칩 → 누르면 그 자리에 입력칸 (프로토타입은 모달 REC-04a — 모달 모양은 디자인 때)
// 로직(길이·연락처 검사)은 useDirectChip
function DirectInput({ onAdd, full, onFull }: { onAdd: (chip: string) => void; full: boolean; onFull: () => void }) {
  const [open, setOpen] = useState(false);
  const d = useDirectChip(onAdd);
  if (!open) return <Chip label="+ 직접 입력" onPress={() => (full ? onFull() : setOpen(true))} />;
  const add = () => void d.submit().then((added) => added && setOpen(false));
  return (
    <View style={{ gap: 4, width: '100%' }}>
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Field value={d.text} onChangeText={d.setText} placeholder={`직접 입력 (${CUSTOM_CHIP_MIN}~${CUSTOM_CHIP_MAX}자)`} maxLength={CUSTOM_CHIP_MAX} autoFocus onSubmitEditing={add} invalid={!!d.problem} />
        </View>
        <Chip label={d.checking ? '확인 중…' : '추가'} disabled={d.checking} onPress={add} />
        <Chip
          label="취소"
          onPress={() => {
            d.reset();
            setOpen(false);
          }}
        />
      </View>
      {d.problem ? <Hint>{d.problem}</Hint> : null}
    </View>
  );
}

// ── REC-05 조건 ──
function ConditionsStep({ f, set }: Props) {
  return (
    <Section title="어떤 조건이었나요? (선택)" help="축마다 여러 개 고를 수 있어요">
      {CONDITION_KEYS.map((k) => {
        const picked = f.conditions[k] ?? [];
        const legacy = picked.filter((v) => !CONDITION_VALUES[k].includes(v));
        const toggle = (v: string) => set('conditions', { ...f.conditions, [k]: picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v] });
        return (
          <View key={k} style={{ gap: 6, marginTop: 8 }}>
            <SubLabel>{CONDITION_LABELS[k]}</SubLabel>
            <ChipWrap>
              {CONDITION_VALUES[k].map((v) => (
                <Chip key={v} label={v} selected={picked.includes(v)} onPress={() => toggle(v)} />
              ))}
              {legacy.map((v) => (
                <Chip key={`legacy-${v}`} label={`${v} (목록 밖 — 눌러서 빼기)`} selected onPress={() => toggle(v)} />
              ))}
            </ChipWrap>
          </View>
        );
      })}
    </Section>
  );
}

// ── REC-06 상황·감정 ──
function FeelingsStep({ f, set, setAll }: Props) {
  const [toastKey, setToastKey] = useState(0);
  const situationList = situationChipsFor(f.genre);
  const typedSituation = f.situationChips.filter((c) => !situationList.includes(c));
  const typedEmotion = f.emotionChips.filter((c) => !(EMOTION_CHIPS as readonly string[]).includes(c));
  const toggleIn = (key: 'situationChips' | 'emotionChips', max: number) => (chip: string) => {
    const now = f[key];
    if (!now.includes(chip) && now.length >= max) {
      setToastKey((k) => k + 1);
      return;
    }
    set(key, toggleChip(now, chip, max));
  };
  const toggleSituation = toggleIn('situationChips', SITUATION_CHIPS_MAX);
  const toggleEmotion = toggleIn('emotionChips', EMOTION_CHIPS_MAX);
  return (
    <View style={{ gap: 20 }}>
      <Section title="기억에 남는 상황 (선택)" help={`최대 ${SITUATION_CHIPS_MAX}개${situationIsFreeInput(f.genre) ? ' · 기타 분야는 직접 입력' : ''}`}>
        {!f.genre ? <Hint>분야를 먼저 골라 주세요 (2단계)</Hint> : null}
        <ChipWrap>
          {situationList.map((c) => (
            <Chip key={c} label={c} selected={f.situationChips.includes(c)} onPress={() => toggleSituation(c)} />
          ))}
          {typedSituation.map((c) => (
            <Chip key={`typed-${c}`} label={c} selected onPress={() => toggleSituation(c)} />
          ))}
          {f.genre ? (
            <DirectInput full={f.situationChips.length >= SITUATION_CHIPS_MAX} onFull={() => setToastKey((k) => k + 1)} onAdd={(c) => toggleSituation(c)} />
          ) : null}
        </ChipWrap>
      </Section>
      {cleanChips(f.situationChips).map((c) => (
        <Panel key={`note-${c}`}>
          <Text style={{ fontWeight: '600', color: WIRE.ink }}>{c} — 그때 어떤 일이 있었나요?</Text>
          <Field
            value={f.situationNotes[c] ?? ''}
            onChangeText={(v) => setAll({ ...f, situationNotes: { ...f.situationNotes, [c]: v } })}
            placeholder="예) 시상식 당일까지 연락이 없어서 조교님께 대신 받았어"
            maxLength={CHIP_NOTE_MAX}
            multiline
          />
        </Panel>
      ))}
      <Section title="그 상황에서 어땠나요? (선택)" help={`최대 ${EMOTION_CHIPS_MAX}개 · 마음이 섞여 있으면 둘 다 골라도 돼요`}>
        <ChipWrap>
          {EMOTION_CHIPS.map((c) => (
            <Chip key={c} label={c} selected={f.emotionChips.includes(c)} onPress={() => toggleEmotion(c)} />
          ))}
          {typedEmotion.map((c) => (
            <Chip key={`typed-${c}`} label={c} selected onPress={() => toggleEmotion(c)} />
          ))}
          <DirectInput full={f.emotionChips.length >= EMOTION_CHIPS_MAX} onFull={() => setToastKey((k) => k + 1)} onAdd={(c) => toggleEmotion(c)} />
        </ChipWrap>
      </Section>
      <Toast text={TWO_LIMIT_TOAST} showKey={toastKey} />
    </View>
  );
}

// ── REC-07 한 줄 ──
function OneLinerStep({ f, set }: Props) {
  const [template, setTemplate] = useState<OneLinerTemplate | null>(null);
  return (
    <View style={{ gap: 20 }}>
      <Section title="한 줄로 남기기 (선택)" help="문장 틀을 고르면 빈칸만 채우면 돼요">
        <ChipWrap>
          {ONE_LINER_TEMPLATES.map((t) => (
            <Chip
              key={t}
              label={t}
              selected={template === t}
              onPress={() => {
                setTemplate(t);
                set('oneLiner', oneLinerFromTemplate(t, f)); // 고른 칩으로 만든 제안 문장 (REC-07-②), 고쳐 쓰면 됨
              }}
            />
          ))}
        </ChipWrap>
        <Field value={f.oneLiner} onChangeText={(v) => set('oneLiner', v)} placeholder="예) 힘들었지만 끝까지 마칠 수 있었어" maxLength={ONE_LINER_MAX} multiline />
        <Text style={{ fontSize: 13, color: WIRE.sub }}>
          {[...f.oneLiner].length} / {ONE_LINER_MAX}
        </Text>
      </Section>
      <Panel>
        <Text style={{ color: WIRE.ink }}>고른 버블과 한 줄이 분석·질문을 만드는 데 쓰여요</Text>
        {/* TODO(기획): "자세히 보기 ›" → AI가 읽은 것 (ANA-01a). 화면·주소가 아직 ROUTING 에 없음 */}
        <Text style={{ fontSize: 13, color: WIRE.sub }}>자세히 보기 ›</Text>
      </Panel>
      <Text style={{ color: WIRE.sub }}>공개 범위는 저장한 뒤 정해요. 기본은 나만 보기예요.</Text>
    </View>
  );
}
