// 기록 칸 (P2-T5a). draft.fields 에 이 모양으로 담고, 저장할 때 validateForSave → toExperienceWrite (src/api/dbMappers.ts)
// 순수 함수만 — fields.test.ts
import { ACTIVITY_TYPES, CONDITION_KEYS, GENRES, type ActivityType, type Genre } from '@/constants/choices';
import {
  ACTIVITY_NAME_MAX,
  ACTIVITY_NAME_MIN,
  CHIP_NOTE_MAX,
  DID_CHIPS_MAX,
  DID_CHIPS_MIN,
  EMOTION_CHIPS_MAX,
  OFFICIAL_PERIOD_MAX,
  OFFICIAL_PERIOD_MIN,
  ONE_LINER_MAX,
  PERIOD_PATTERN,
  PLACE_MAX,
  ROLE_MAX,
  ROLE_MIN,
  SITUATION_CHIPS_MAX,
} from '@/constants/limits';
import type { ExperienceInput, MyExperience } from '@/models';

import type { RecordStep } from './draft';

// 칸 모양은 src/models/experience.ts 의 ExperienceInput (저장소가 받는 입력과 같은 것)
export type RecordFields = ExperienceInput;

export const EMPTY_FIELDS: RecordFields = {
  status: 'done',
  activityName: '',
  officialActivityId: null,
  officialPeriod: null,
  genre: null,
  type: null,
  role: '',
  periodStart: '',
  periodEnd: '',
  place: '',
  didChips: [],
  didNotes: {},
  conditions: {},
  situationChips: [],
  situationNotes: {},
  emotionChips: [],
  oneLiner: '',
};

// draft.fields(폰에 남은 값, 예전 뼈대의 "가짜 입력" 글자일 수도 있음) → RecordFields. 모양이 다른 칸은 빈 값
export function readFields(raw: Record<string, unknown>): RecordFields {
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  const notes = (v: unknown): Record<string, string> =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string'))
      : {};
  const cond = raw.conditions && typeof raw.conditions === 'object' && !Array.isArray(raw.conditions) ? (raw.conditions as Record<string, unknown>) : {};
  return {
    status: raw.status === 'in_progress' ? 'in_progress' : 'done',
    activityName: str(raw.activityName),
    officialActivityId: typeof raw.officialActivityId === 'string' ? raw.officialActivityId : null,
    officialPeriod: typeof raw.officialPeriod === 'number' ? raw.officialPeriod : null,
    genre: (GENRES as readonly string[]).includes(str(raw.genre)) ? (raw.genre as Genre) : null,
    type: (ACTIVITY_TYPES as readonly string[]).includes(str(raw.type)) ? (raw.type as ActivityType) : null,
    role: str(raw.role),
    periodStart: str(raw.periodStart),
    periodEnd: str(raw.periodEnd),
    place: str(raw.place),
    didChips: list(raw.didChips),
    didNotes: notes(raw.didNotes),
    conditions: Object.fromEntries(CONDITION_KEYS.map((k) => [k, list(cond[k])]).filter(([, v]) => v.length)),
    situationChips: list(raw.situationChips),
    situationNotes: notes(raw.situationNotes),
    emotionChips: list(raw.emotionChips),
    oneLiner: str(raw.oneLiner),
  };
}

// 수정 모드: 저장된 경험 → 칸 (P2-T5a). 고칠 때 버전 확인용 updatedAt 은 draft 에 따로
export function fieldsFromExperience(e: MyExperience): RecordFields {
  const cond = e.conditions;
  return {
    status: e.status === 'in_progress' ? 'in_progress' : 'done',
    activityName: e.activityName,
    officialActivityId: e.officialActivityId,
    officialPeriod: e.officialPeriod,
    genre: (GENRES as readonly string[]).includes(e.genre) ? (e.genre as Genre) : null,
    type: e.type && (ACTIVITY_TYPES as readonly string[]).includes(e.type) ? (e.type as ActivityType) : null,
    role: e.role,
    periodStart: e.periodStart,
    periodEnd: e.periodEnd ?? '',
    place: e.place ?? '',
    didChips: e.didChips,
    didNotes: e.didNotes,
    conditions: Object.fromEntries(
      CONDITION_KEYS.map((k) => [k, Array.isArray(cond[k]) ? (cond[k] as unknown[]).filter((x): x is string => typeof x === 'string') : []]).filter(
        ([, v]) => v.length,
      ),
    ),
    situationChips: e.situationChips,
    situationNotes: e.situationNotes,
    emotionChips: e.emotionChips,
    oneLiner: e.oneLiner ?? '',
  };
}

export type FieldProblem = { field: keyof RecordFields; reason: string; step: RecordStep };

const len = (s: string) => [...s.trim()].length; // DB char_length 와 같게 글자 단위 (앞뒤 공백은 보낼 때 뺀다)

// 저장 전 검사. DB 제약과 같은 기준 (숫자는 limits.ts, 출처는 거기 주석). 비면 저장 가능
// 4단계(주로 한 일)까지가 필수 — CLAUDE.md 6장
export function validateForSave(f: RecordFields): FieldProblem[] {
  const p: FieldProblem[] = [];
  const add = (field: keyof RecordFields, step: RecordStep, reason: string) => p.push({ field, step, reason });
  if (len(f.activityName) < ACTIVITY_NAME_MIN || len(f.activityName) > ACTIVITY_NAME_MAX)
    add('activityName', 'activity', `활동 이름 ${ACTIVITY_NAME_MIN}~${ACTIVITY_NAME_MAX}자`);
  if (f.officialPeriod !== null && (f.officialPeriod < OFFICIAL_PERIOD_MIN || f.officialPeriod > OFFICIAL_PERIOD_MAX))
    add('officialPeriod', 'activity', `기수 ${OFFICIAL_PERIOD_MIN}~${OFFICIAL_PERIOD_MAX}`);
  if (!f.genre) add('genre', 'genre', '분야 고르기 (필수)');
  if (len(f.role) < ROLE_MIN || len(f.role) > ROLE_MAX) add('role', 'role', `역할 ${ROLE_MIN}~${ROLE_MAX}자`);
  if (!PERIOD_PATTERN.test(f.periodStart)) add('periodStart', 'role', '시작 달 YYYY-MM');
  if (f.periodEnd && !PERIOD_PATTERN.test(f.periodEnd)) add('periodEnd', 'role', '끝 달 YYYY-MM');
  else if (f.periodEnd && PERIOD_PATTERN.test(f.periodStart) && f.periodEnd < f.periodStart) add('periodEnd', 'role', '끝 달이 시작보다 앞');
  if (len(f.place) > PLACE_MAX) add('place', 'role', `장소 ${PLACE_MAX}자 이하`);
  const did = cleanChips(f.didChips);
  if (did.length < DID_CHIPS_MIN || did.length > DID_CHIPS_MAX) add('didChips', 'did', `주로 한 일 ${DID_CHIPS_MIN}~${DID_CHIPS_MAX}개`);
  if (Object.values(f.didNotes).some((n) => len(n) > CHIP_NOTE_MAX)) add('didNotes', 'did', `보강 ${CHIP_NOTE_MAX}자 이하`);
  if (cleanChips(f.situationChips).length > SITUATION_CHIPS_MAX) add('situationChips', 'feelings', `상황 ${SITUATION_CHIPS_MAX}개까지`);
  if (Object.values(f.situationNotes).some((n) => len(n) > CHIP_NOTE_MAX)) add('situationNotes', 'feelings', `상황 보강 ${CHIP_NOTE_MAX}자 이하`);
  if (cleanChips(f.emotionChips).length > EMOTION_CHIPS_MAX) add('emotionChips', 'feelings', `감정 ${EMOTION_CHIPS_MAX}개까지`);
  if (len(f.oneLiner) > ONE_LINER_MAX) add('oneLiner', 'one-liner', `한 줄 ${ONE_LINER_MAX}자 이하`);
  return p;
}

// 칩: 앞뒤 공백 빼고, 빈 것·같은 것 빼기
export function cleanChips(chips: string[]): string[] {
  return [...new Set(chips.map((c) => c.trim()).filter(Boolean))];
}

// "부스 운영, 일정 관리" → ['부스 운영', '일정 관리'] (자유 입력 stub 용 — 칩 목록이 오면 버튼으로, TODO(기획))
export function chipsFromText(text: string): string[] {
  return text.split(',').map((c) => c.trim()).filter(Boolean);
}
