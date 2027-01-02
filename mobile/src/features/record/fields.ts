// 기록 칸 (P2-T5a). draft.fields 에 이 모양으로 담고, 저장할 때 validateForSave → toExperienceWrite (src/api/dbMappers.ts)
// 순수 함수만 — fields.test.ts
import {
  CONDITION_KEYS,
  EMOTION_CHIPS,
  EMOTION_FREE_INPUT,
  GENRES,
  NO_SITUATION_CHIP,
  SITUATION_CHIPS_BY_GENRE,
  activityTypeOptions,
  didChipsFor,
  situationChipsFor,
  situationIsFreeInput,
  type ActivityType,
  type Genre,
  type OneLinerTemplate,
} from '@/constants/choices';
import {
  ACTIVITY_NAME_MAX,
  ACTIVITY_NAME_MIN,
  CHIP_NOTE_MAX,
  CUSTOM_CHIP_MAX,
  CUSTOM_CHIP_MIN,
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
  SITUATION_CHIPS_MIN,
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
  customChips: [],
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
    type: (activityTypeOptions() as readonly string[]).includes(str(raw.type)) ? (raw.type as ActivityType) : null,
    role: str(raw.role),
    periodStart: str(raw.periodStart),
    periodEnd: str(raw.periodEnd),
    place: str(raw.place),
    didChips: list(raw.didChips),
    didNotes: notes(raw.didNotes),
    customChips: list(raw.customChips),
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
  const genre = (GENRES as readonly string[]).includes(e.genre) ? (e.genre as Genre) : null;
  // 칩 목록이 생기기 전(12/27 전)에 자유 입력한 한 일 칩은 "직접 입력"(custom_chips)으로 옮겨 연다 — 그대로 두면 목록 밖이라 저장이 막힘 (12/28 하영 제보)
  const listed = didChipsFor(genre);
  const legacyDid = genre ? e.didChips.filter((c) => !listed.includes(c)) : [];
  return {
    status: e.status === 'in_progress' ? 'in_progress' : 'done',
    activityName: e.activityName,
    officialActivityId: e.officialActivityId,
    officialPeriod: e.officialPeriod,
    genre,
    type: e.type && (activityTypeOptions() as readonly string[]).includes(e.type) ? (e.type as ActivityType) : null,
    role: e.role,
    periodStart: e.periodStart,
    periodEnd: e.periodEnd ?? '',
    place: e.place ?? '',
    didChips: e.didChips.filter((c) => !legacyDid.includes(c)),
    didNotes: e.didNotes,
    customChips: cleanChips([...e.customChips, ...legacyDid]),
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
// 필수는 1~4단계 + 6단계 상황 (01/02 지은 결정 5)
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
  // 끝난 활동은 끝 달 필수, 진행 중은 끝 달 없음 (프로토타입 REC-03-②, 12/27)
  if (f.status === 'done' && !f.periodEnd) add('periodEnd', 'role', '끝난 달을 적어 주세요');
  else if (f.periodEnd && !PERIOD_PATTERN.test(f.periodEnd)) add('periodEnd', 'role', '끝 달 YYYY-MM');
  else if (f.periodEnd && PERIOD_PATTERN.test(f.periodStart) && f.periodEnd < f.periodStart) add('periodEnd', 'role', PERIOD_END_BEFORE_START);
  if (len(f.place) > PLACE_MAX) add('place', 'role', `장소 ${PLACE_MAX}자 이하`);
  const did = cleanChips(f.didChips);
  const custom = customOnly(f);
  // 목록 칩 + 직접 입력 합쳐 3개까지. DB 는 목록 칩(did_chips)이 1개 이상이어야 받음 (명세_차이 B-06)
  const didReason = didProblem(f.didChips, f.customChips);
  if (didReason) add('didChips', 'did', didReason);
  if (custom.some((c) => [...c].length < CUSTOM_CHIP_MIN || [...c].length > CUSTOM_CHIP_MAX)) add('customChips', 'did', `직접 입력은 ${CUSTOM_CHIP_MIN}~${CUSTOM_CHIP_MAX}자`);
  // 목록 밖 칩 (분야를 바꿨거나 예전 자유 입력 기록을 고칠 때) — 칩 글자가 갈라지면 분석·질문이 다른 칩으로 셈
  if (f.genre && did.some((c) => !didChipsFor(f.genre).includes(c))) add('didChips', 'did', '목록에 없는 한 일 칩 — 다시 고르기');
  if (Object.values(f.didNotes).some((n) => len(n) > CHIP_NOTE_MAX)) add('didNotes', 'did', `보강 ${CHIP_NOTE_MAX}자 이하`);
  const situationReason = situationProblem(f.genre, f.situationChips);
  if (situationReason) add('situationChips', 'feelings', situationReason);
  if (Object.values(f.situationNotes).some((n) => len(n) > CHIP_NOTE_MAX)) add('situationNotes', 'feelings', `상황 보강 ${CHIP_NOTE_MAX}자 이하`);
  if (cleanChips(f.emotionChips).length > EMOTION_CHIPS_MAX) add('emotionChips', 'feelings', `감정 ${EMOTION_CHIPS_MAX}개까지`);
  if (!EMOTION_FREE_INPUT && cleanChips(f.emotionChips).some((c) => !(EMOTION_CHIPS as readonly string[]).includes(c)))
    add('emotionChips', 'feelings', '목록에 없는 감정');
  if (len(f.oneLiner) > ONE_LINER_MAX) add('oneLiner', 'one-liner', `한 줄 ${ONE_LINER_MAX}자 이하`);
  return p;
}

// 한 일 개수 검사 (처음 기록·회차 같이). 목록 칩 + 직접 입력 합쳐 3개, 목록 칩 1개 이상 (B-06 결정)
export function didProblem(didChips: string[], customChips: string[]): string | null {
  const did = cleanChips(didChips);
  const custom = cleanChips(customChips).filter((c) => !did.includes(c));
  if (did.length + custom.length > DID_CHIPS_MAX) return `주로 한 일은 ${DID_CHIPS_MAX}개까지`;
  if (did.length < DID_CHIPS_MIN) return custom.length ? '목록에서 1개 이상 골라야 저장돼요' : `주로 한 일 ${DID_CHIPS_MIN}개 이상`;
  return null;
}

// 상황 검사 (처음 기록·회차 같이). 목록 칩 1개 이상, 기타 분야는 목록이 없어 직접 입력 1개 이상으로 충족. 괜찮으면 null
// 직접 입력도 situation_chips 같은 칸에 저장되므로 목록과 대조해서 구분한다
export function situationProblem(genre: Genre | null, chips: string[]): string | null {
  const situation = cleanChips(chips);
  if (situation.length > SITUATION_CHIPS_MAX) return `상황 ${SITUATION_CHIPS_MAX}개까지`;
  if (situation.includes(NO_SITUATION_CHIP) && situation.length > 1) return `'${NO_SITUATION_CHIP}'는 다른 상황과 같이 고를 수 없어요`;
  // 다른 분야의 목록 칩 (분야를 바꾼 뒤 남은 것)
  if (genre && situation.some((c) => isOtherGenreSituation(c, genre))) return '다른 분야의 상황 칩 — 다시 고르기';
  const counted = situationIsFreeInput(genre) ? situation : situation.filter((c) => situationChipsFor(genre).includes(c));
  if (counted.length >= SITUATION_CHIPS_MIN) return null;
  return situation.length ? `상황도 목록에서 ${SITUATION_CHIPS_MIN}개 이상 골라야 저장돼요` : `상황 ${SITUATION_CHIPS_MIN}개 이상`;
}

// 상황 칩 누르기: "특별한 일 없었어요"를 고르면 나머지가 빠지고, 다른 칩을 고르면 그게 빠진다
export function toggleSituation(selected: string[], chip: string, max: number = SITUATION_CHIPS_MAX): string[] {
  if (chip === NO_SITUATION_CHIP) return selected.includes(chip) ? [] : [chip];
  return toggleChip(selected.filter((c) => c !== NO_SITUATION_CHIP), chip, max);
}

// 더 고를 수 없는지 (안내용). "특별한 일 없었어요"는 바꿔치기라 세지 않음
export function situationFull(selected: string[], chip: string, max: number = SITUATION_CHIPS_MAX): boolean {
  return chip !== NO_SITUATION_CHIP && !selected.includes(chip) && selected.filter((c) => c !== NO_SITUATION_CHIP).length >= max;
}

// 칩: 앞뒤 공백 빼고, 빈 것·같은 것 빼기
export function cleanChips(chips: string[]): string[] {
  return [...new Set(chips.map((c) => c.trim()).filter(Boolean))];
}

// "부스 운영, 일정 관리" → ['부스 운영', '일정 관리'] (자유 입력 stub 용 — 칩 목록이 오면 버튼으로, TODO(기획))
export function chipsFromText(text: string): string[] {
  return text.split(',').map((c) => c.trim()).filter(Boolean);
}

// 어느 분야의 목록 칩인지 (직접 입력이면 false)
const ALL_SITUATION_CHIPS = new Set(Object.values(SITUATION_CHIPS_BY_GENRE).flat());
function isOtherGenreSituation(chip: string, genre: Genre | null): boolean {
  return ALL_SITUATION_CHIPS.has(chip) && !situationChipsFor(genre).includes(chip);
}

// 직접 입력 한 일 (목록 칩과 같은 글자는 빼고)
export function customOnly(f: RecordFields): string[] {
  const did = cleanChips(f.didChips);
  return cleanChips(f.customChips).filter((c) => !did.includes(c));
}

// 분야를 바꾸면 빠질 칩 (확인 창용, REC-02-①). 직접 입력 칩은 안 빠짐
export function chipsLostByGenre(f: RecordFields, genre: Genre): string[] {
  if (f.genre === genre) return [];
  const next = withGenre(f, genre);
  return [...f.didChips.filter((c) => !next.didChips.includes(c)), ...f.situationChips.filter((c) => !next.situationChips.includes(c))];
}

// 분야를 바꾸면 그 분야에 없는 목록 칩(과 그 보강)은 선택에서 빠진다 (12/27 하영). 직접 입력한 상황은 남음
export function withGenre(f: RecordFields, genre: Genre): RecordFields {
  if (f.genre === genre) return f;
  const did = f.didChips.filter((c) => didChipsFor(genre).includes(c));
  const situation = f.situationChips.filter((c) => (situationIsFreeInput(genre) ? !ALL_SITUATION_CHIPS.has(c) : !isOtherGenreSituation(c, genre)));
  const keep = (notes: Record<string, string>, chips: string[]) => Object.fromEntries(Object.entries(notes).filter(([k]) => chips.includes(k)));
  return {
    ...f,
    genre,
    didChips: did,
    didNotes: keep(f.didNotes, [...did, ...f.customChips]),
    situationChips: situation,
    situationNotes: keep(f.situationNotes, situation),
  };
}

// 칩 하나 누르기: 골라져 있으면 빼고, 아니면 max 개까지만 넣음 (넘으면 그대로)
export function toggleChip(selected: string[], chip: string, max: number): string[] {
  if (selected.includes(chip)) return selected.filter((c) => c !== chip);
  return selected.length >= max ? selected : [...selected, chip];
}

export const PERIOD_END_BEFORE_START = '끝나는 달이 시작보다 빨라요';

// 단계마다 "다음"을 켤 수 있는지 (프로토타입 REC-01-④·02-③·03-④). 한 일·상황도 필수라 4·6단계도 막음 (01/02)
export function stepReady(step: RecordStep, f: RecordFields): boolean {
  const problems = validateForSave(f).filter((p) => p.step === step);
  switch (step) {
    case 'activity':
    case 'genre':
    case 'role':
    case 'did':
    case 'feelings':
      return problems.length === 0;
    default:
      return true; // 5·7단계는 선택
  }
}

// "2026.05"·"2026-5"·"2026/05" → "2026-05" (DB 는 YYYY-MM). 모양이 다르면 그대로 (검사가 막음)
export function normalizeMonth(text: string): string {
  const m = /^\s*(\d{4})\s*[.\-/]\s*(\d{1,2})\s*\.?\s*$/.exec(text);
  if (!m) return text;
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? `${m[1]}-${String(month).padStart(2, '0')}` : text;
}

// "2026-05" → "2026.05" (화면 표시, 프로토타입 모양)
export function displayMonth(value: string): string {
  return PERIOD_PATTERN.test(value) ? value.replace('-', '.') : value;
}

// "2026-05" ~ "2026-06" → "2026.05~06" (같은 해), 진행 중이면 "2026.05~"
export function periodLabel(f: Pick<RecordFields, 'periodStart' | 'periodEnd' | 'status'>): string {
  if (!PERIOD_PATTERN.test(f.periodStart)) return '';
  const start = displayMonth(f.periodStart);
  if (f.status === 'in_progress' || !PERIOD_PATTERN.test(f.periodEnd)) return `${start}~`;
  if (f.periodEnd === f.periodStart) return start;
  return f.periodEnd.slice(0, 4) === f.periodStart.slice(0, 4) ? `${start}~${f.periodEnd.slice(5)}` : `${start}~${displayMonth(f.periodEnd)}`;
}

// 감정 칩 "힘들었다" → 문장 조각. 목록 감정은 모두 "~었다/았다/했다/됐다/겠다" 꼴
const stem = (emotion: string) => (emotion.endsWith('다') ? emotion.slice(0, -1) : emotion);

// 문장 틀 고르기 (REC-07-①②): 고른 칩으로 만든 제안 문장. 칩이 모자라면 틀 글자 그대로 (빈칸 ~ 을 채우게)
export function oneLinerFromTemplate(template: OneLinerTemplate, f: RecordFields): string {
  const emotions = cleanChips(f.emotionChips).filter((e) => e.endsWith('다'));
  switch (template) {
    case '~했지만 ~했어':
      return emotions.length >= 2 ? `${stem(emotions[0])}지만 ${stem(emotions[1])}어` : template;
    case '~할 때 ~해서 좋았어':
    case '다음엔 ~해보고 싶어':
      return template;
  }
}
