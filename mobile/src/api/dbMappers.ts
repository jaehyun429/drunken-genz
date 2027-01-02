// Supabase 행(snake_case) → 앱 모델 (ROADMAP P2-T1 Supabase 절반). 순수 함수만
// 행 타입은 자동 생성 src/types/supabase.ts — 컬럼이 바뀌면 여기서 컴파일 에러가 난다
import {
  BATCH_FAILURE_REASONS,
  BATCH_STATUSES,
  EXPERIENCE_STATUSES,
  QUESTION_TYPES,
  VISIBILITIES,
  pickEnum,
  type AnalysisPreview,
  type ExperienceInput,
  type MyExperience,
  type MyExperienceBrief,
  type MyProfile,
  type MyProfilePatch,
  type MyQuestion,
  type NotificationSettings,
  type Reminder,
  type QuestionBatch,
  type QuestionPatch,
  type ExperienceLog,
  type ExperienceLogInput,
  type InboxItem,
} from '@/models';
import { ANALYSIS_MIN_RECORDS } from '@/constants/limits';
import type { Json, Tables, TablesInsert, TablesUpdate } from '@/types/supabase';

import { AppError } from './AppError';

export type ExperienceRow = Tables<'experience'>;
export type ProfileRow = Tables<'profile'>;
export type QuestionRow = Tables<'question'>;
export type QuestionBatchRow = Tables<'question_batch'>;

// 질문 (P2-T6). 모르는 type 은 'unknown' → 화면이 숨김 (API 명세 1.3)
export function toMyQuestion(row: QuestionRow): MyQuestion {
  return {
    id: row.id,
    experienceId: row.experience_id,
    type: pickEnum(row.type, QUESTION_TYPES, 'MyQuestion.type'),
    axis: row.axis,
    text: row.text,
    source: row.source,
    generation: row.generation,
    saved: row.saved,
    memo: row.memo,
    answer: row.answer,
    linkedExperienceId: row.linked_experience_id,
    doneAnswer: row.done_answer,
    notifyOnRelated: row.notify_on_related,
    sourceActivityName: row.source_activity_name,
    createdAt: row.created_at,
  };
}

// 질문 칸 바꾸기 → update 행 (앱이 쓸 수 있는 칸만)
export function toQuestionUpdate(patch: QuestionPatch): TablesUpdate<'question'> {
  const out: TablesUpdate<'question'> = {};
  if (patch.saved !== undefined) out.saved = patch.saved;
  if (patch.memo !== undefined) out.memo = patch.memo?.trim() ? patch.memo.trim() : null;
  if (patch.linkedExperienceId !== undefined) out.linked_experience_id = patch.linkedExperienceId;
  if (patch.doneAnswer !== undefined) out.done_answer = patch.doneAnswer?.replace(/\s*\n\s*/g, ' ').trim() || null;
  if (patch.notifyOnRelated !== undefined) out.notify_on_related = patch.notifyOnRelated;
  return out;
}

export function toQuestionBatch(row: QuestionBatchRow): QuestionBatch {
  return {
    id: row.id,
    generation: row.generation,
    status: pickEnum(row.status, BATCH_STATUSES, 'QuestionBatch.status'),
    failureReason: row.failure_reason === null ? null : pickEnum(row.failure_reason, BATCH_FAILURE_REASONS, 'QuestionBatch.failureReason'),
    noNew: row.no_new,
    createdAt: row.created_at,
    finishedAt: row.finished_at,
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// jsonb 객체 → Record. 모양이 다르면 {} (RULES: 기본값 + 경고 로그)
function jsonObject(value: Json, field: string): Record<string, unknown> {
  if (isPlainObject(value)) return value;
  if (__DEV__) console.warn(`[모양이 다른 jsonb] ${field} 가 객체가 아님 → {}`);
  return {};
}

// 보강글 jsonb { 칩: "한 줄" } → 글자 아닌 값은 빼고 경고
function jsonNotes(value: Json, field: string): Record<string, string> {
  const notes: Record<string, string> = {};
  for (const [key, note] of Object.entries(jsonObject(value, field))) {
    if (typeof note === 'string') notes[key] = note;
    else if (__DEV__) console.warn(`[모양이 다른 jsonb] ${field}.${key} 가 글자가 아님 → 뺌`);
  }
  return notes;
}

export function toMyExperience(row: ExperienceRow): MyExperience {
  return {
    id: row.id,
    status: pickEnum(row.status, EXPERIENCE_STATUSES, 'MyExperience.status'),
    activityName: row.activity_name,
    officialActivityId: row.official_activity_id,
    officialPeriod: row.official_period,
    genre: row.genre,
    type: row.type,
    role: row.role,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    place: row.place,
    didChips: row.did_chips,
    didNotes: jsonNotes(row.did_notes, 'MyExperience.didNotes'),
    customChips: row.custom_chips,
    conditions: jsonObject(row.conditions, 'MyExperience.conditions'),
    situationChips: row.situation_chips,
    situationNotes: jsonNotes(row.situation_notes, 'MyExperience.situationNotes'),
    emotionChips: row.emotion_chips,
    oneLiner: row.one_liner,
    aiTags: row.ai_tags,
    visibility: pickEnum(row.visibility, VISIBILITIES, 'MyExperience.visibility'),
    acceptQuestions: row.accept_questions,
    pinned: row.pinned,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toMyExperienceBrief(row: Pick<ExperienceRow, 'id' | 'activity_name' | 'genre' | 'status' | 'visibility' | 'period_start' | 'created_at'>): MyExperienceBrief {
  return {
    id: row.id,
    activityName: row.activity_name,
    genre: row.genre,
    status: pickEnum(row.status, EXPERIENCE_STATUSES, 'MyExperienceBrief.status'),
    visibility: pickEnum(row.visibility, VISIBILITIES, 'MyExperienceBrief.visibility'),
    periodStart: row.period_start,
    createdAt: row.created_at,
  };
}

export function toMyProfile(row: ProfileRow): MyProfile {
  return {
    userId: row.user_id,
    nickname: row.nickname,
    school: row.school,
    majorField: row.major_field,
    grade: row.grade,
    bio: row.bio,
    schoolVerified: row.school_verified,
    show: { school: row.show_school, major: row.show_major, grade: row.show_grade, bio: row.show_bio, qa: row.show_qa },
    updatedAt: row.updated_at,
  };
}

// ── 쓰기 (P2-T5a) ──
// 앱이 experience 에 쓸 수 있는 칸 — db/000_soyun_record.sql 의 grant insert/update 와 같아야 한다
// (user_id 는 DB 기본값 auth.uid(), visibility·published_*·masked·accept_*·embedding 은 서버만. official_org_id·show_org 는 12/7 뺌,
//  photos 는 MVP 제외, ai_tags·pinned 는 정리 확인·보관소 Task 에서). 테스트가 이 목록 밖 칸을 보내지 않는지 본다
export type ExperienceWrite = Pick<
  TablesInsert<'experience'>,
  | 'status'
  | 'activity_name'
  | 'official_activity_id'
  | 'official_period'
  | 'genre'
  | 'type'
  | 'role'
  | 'period_start'
  | 'period_end'
  | 'place'
  | 'did_chips'
  | 'did_notes'
  | 'custom_chips'
  | 'conditions'
  | 'situation_chips'
  | 'situation_notes'
  | 'emotion_chips'
  | 'one_liner'
>;

const blankToNull = (s: string) => (s.trim() ? s.trim() : null);
const chips = (list: string[]) => [...new Set(list.map((c) => c.trim()).filter(Boolean))];
// 보강글은 고른 칩 것만, 빈 글은 뺌
function notesFor(selected: string[], notes: Record<string, string>): Record<string, string> {
  return Object.fromEntries(selected.flatMap((c) => (notes[c]?.trim() ? [[c, notes[c].trim()]] : [])));
}

// 입력 → DB 행 (insert·update 둘 다). 검사는 앞에서 끝났다고 보지만 genre 가 없으면 여기서도 막는다
export function toExperienceWrite(input: ExperienceInput): ExperienceWrite {
  if (!input.genre) throw new AppError('VALIDATION_FAILED', '분야 없음', { details: { field: 'genre' } });
  const did = chips(input.didChips);
  const custom = chips(input.customChips).filter((c) => !did.includes(c));
  const situation = chips(input.situationChips);
  const conditions = Object.fromEntries(Object.entries(input.conditions).map(([k, v]) => [k, chips(v ?? [])]).filter(([, v]) => v.length));
  return {
    status: input.status,
    activity_name: input.activityName.trim(),
    official_activity_id: input.officialActivityId,
    official_period: input.officialPeriod,
    genre: input.genre,
    type: input.type,
    role: input.role.trim(),
    period_start: input.periodStart.trim(),
    period_end: blankToNull(input.periodEnd),
    place: blankToNull(input.place),
    did_chips: did,
    did_notes: notesFor([...did, ...custom], input.didNotes),
    custom_chips: custom,
    conditions,
    situation_chips: situation,
    situation_notes: notesFor(situation, input.situationNotes),
    emotion_chips: chips(input.emotionChips),
    one_liner: blankToNull(input.oneLiner),
  };
}

export type ExperienceLogRow = Tables<'experience_log'>;

export function toExperienceLog(row: ExperienceLogRow): ExperienceLog {
  return {
    id: row.id,
    experienceId: row.experience_id,
    logDate: row.log_date,
    didChips: [], // TODO(소윤): experience_log.did_chips·custom_chips 칸이 생기면 (B-14)
    situationChips: row.situation_chips,
    emotionChips: row.emotion_chips,
    oneLiner: row.one_liner,
    createdAt: row.created_at,
  };
}

// TODO(소윤): 한 일(did_chips·custom_chips) 칸이 생기면 여기에 추가 (B-14). 그 전엔 LOG_SAVE_READY 가 저장을 막음
// 회차 기록 쓰기 칸 — grant insert (id, experience_id, user_id, log_date, situation_chips, emotion_chips, one_liner, extras) (db/000:202)
export function toLogWrite(id: string, experienceId: string, input: ExperienceLogInput): TablesInsert<'experience_log'> {
  const chipsOf = (v: string[]) => [...new Set(v.map((c) => c.trim()).filter(Boolean))];
  return {
    id,
    experience_id: experienceId,
    log_date: input.logDate,
    situation_chips: chipsOf(input.situationChips),
    emotion_chips: chipsOf(input.emotionChips),
    one_liner: input.oneLiner.trim() ? input.oneLiner.trim() : null,
  };
}

// 저장된 공개용 문장 (analysis_run.criteria jsonb — 서버 analysis/service.py: public, edited_public). 직접 고친 게 있으면 그것
export function publicCriteriaText(criteria: Json | null | undefined): string | null {
  if (!isPlainObject(criteria)) return null;
  const pick = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  return pick(criteria.edited_public) ?? pick(criteria.public);
}

// 내가 '맞아요'(yes)·'수정할게요'(edit) 한 공개용 문장만 (PRF-02 한 문장, 확정표 26.1). 아직 모르겠어요·응답 안 함이면 null
// 새 문장을 받으면 서버가 feedback 을 지워서 다시 확인해야 고를 수 있음
export function confirmedPublicText(criteria: Json | null | undefined): string | null {
  if (!isPlainObject(criteria)) return null;
  return criteria.feedback === 'yes' || criteria.feedback === 'edit' ? publicCriteriaText(criteria) : null;
}

// 홈 분석 카드 (HOME-01). 숨긴·영구 제외 패턴은 빼고 근거 많은 순 — 서버 /analysis 와 같은 순서 (API 명세 v0.3.3)
type PatternPreviewRow = Pick<Tables<'analysis_pattern'>, 'text' | 'edited_text' | 'hidden' | 'excluded' | 'reask' | 'evidence'>;
export function toAnalysisPreview(input: { recordCount: number; analyzed: boolean; patterns: PatternPreviewRow[] }): AnalysisPreview {
  const visible = input.patterns
    .filter((p) => !p.hidden && !p.excluded)
    .map((p) => ({ p, n: Array.isArray(p.evidence) ? p.evidence.length : 0 }))
    .sort((a, b) => b.n - a.n);
  const locked = input.recordCount < ANALYSIS_MIN_RECORDS;
  const top = visible[0]?.p;
  return {
    recordCount: input.recordCount,
    locked,
    analyzed: input.analyzed && !locked,
    topPattern: locked || !top ? null : (top.edited_text ?? top.text),
    reaskCount: locked ? 0 : visible.filter(({ p }) => p.reask != null).length,
  };
}

// ── 알림 설정 (N2·N3, 재현 db/001 notification_setting) ──
export type NotificationSettingRow = Tables<'notification_setting'>;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

// 리마인드 하나. 모양이 다르면 null (그 키는 화면에서 '꺼짐'으로)
export function toReminder(value: unknown): Reminder | null {
  if (!isPlainObject(value) || !Array.isArray(value.days) || typeof value.time !== 'string') return null;
  const time = value.time.slice(0, 5);
  if (!HHMM.test(time)) return null;
  const days = [...new Set(value.days.filter((d): d is number => Number.isInteger(d)).map((d) => ((d % 7) + 7) % 7))].sort();
  return days.length ? { days, time } : null;
}

export function toReminders(value: Json): Record<string, Reminder> {
  const out: Record<string, Reminder> = {};
  for (const [key, v] of Object.entries(jsonObject(value, 'NotificationSettings.reminders'))) {
    const r = toReminder(v);
    if (r) out[key] = r;
    else if (__DEV__) console.warn(`[모양이 다른 jsonb] reminders.${key} → 뺌`);
  }
  return out;
}

// 행이 없으면 DB 기본값과 같은 값 (push 켬, 분류 전부 켬, 리마인드 없음)
export function toNotificationSettings(row: Pick<NotificationSettingRow, 'push_enabled' | 'types' | 'reminders' | 'updated_at'> | null): NotificationSettings {
  if (!row) return { pushEnabled: true, types: {}, reminders: {}, updatedAt: null };
  const types: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(jsonObject(row.types, 'NotificationSettings.types'))) if (typeof v === 'boolean') types[k] = v;
  return { pushEnabled: row.push_enabled, types, reminders: toReminders(row.reminders), updatedAt: row.updated_at };
}

// reminders jsonb 에 한 활동만 넣거나 뺀다. 다른 키(모양이 달라 앱이 못 읽은 것 포함)는 그대로 둔다
export function withReminder(raw: Json | null | undefined, experienceId: string, reminder: Reminder | null): Record<string, Json> {
  const next: Record<string, Json> = { ...(isPlainObject(raw) ? (raw as Record<string, Json>) : {}) };
  if (reminder) next[experienceId] = { days: [...reminder.days].sort(), time: reminder.time };
  else delete next[experienceId];
  return next;
}

// types jsonb 에 분류 하나만. 끔 = false, 켬 = 키를 지움 (서버: 없는 키 = 켬, false 만 끔). 다른 키는 그대로
export function withType(raw: Json | null | undefined, key: string, on: boolean): Record<string, Json> {
  const next: Record<string, Json> = { ...(isPlainObject(raw) ? (raw as Record<string, Json>) : {}) };
  if (on) delete next[key];
  else next[key] = false;
  return next;
}

// ── 알림함 (N4, notification) ──
export type NotificationRow = Tables<'notification'>;
export function toInboxItem(row: Pick<NotificationRow, 'id' | 'type' | 'payload' | 'count' | 'read' | 'created_at'>, activityName: string | null = null): InboxItem {
  return {
    id: row.id,
    type: row.type,
    payload: jsonObject(row.payload, 'InboxItem.payload'),
    count: row.count,
    read: row.read,
    createdAt: row.created_at,
    activityName,
  };
}

// 내 경험 이름을 붙일 알림의 experience_id (payload 의 경험이 내 것인 종류만 — answer·report_restored 는 남의 카드일 수 있어 뺌)
export const OWN_EXPERIENCE_TYPES = ['new_question', 'reminder', 'helpful'] as const;
export function ownExperienceId(row: { type: string; payload: Json }): string | null {
  if (!(OWN_EXPERIENCE_TYPES as readonly string[]).includes(row.type) || !isPlainObject(row.payload)) return null;
  const id = row.payload.experience_id;
  return typeof id === 'string' && id ? id : null;
}

// ── 내 프로필 고치기 (N5) — grant update 칸만 (db/000:319). school_verified 는 앱이 못 바꿈 ──
export function toProfileUpdate(patch: MyProfilePatch): TablesUpdate<'profile'> {
  const out: TablesUpdate<'profile'> = {};
  const text = (v: string | null) => (v?.trim() ? v.trim() : null);
  if (patch.nickname !== undefined) out.nickname = patch.nickname.trim();
  if (patch.school !== undefined) out.school = text(patch.school);
  if (patch.majorField !== undefined) out.major_field = text(patch.majorField);
  if (patch.grade !== undefined) out.grade = text(patch.grade);
  if (patch.bio !== undefined) out.bio = text(patch.bio);
  const show = patch.show ?? {};
  if (show.school !== undefined) out.show_school = show.school;
  if (show.major !== undefined) out.show_major = show.major;
  if (show.grade !== undefined) out.show_grade = show.grade;
  if (show.bio !== undefined) out.show_bio = show.bio;
  if (show.qa !== undefined) out.show_qa = show.qa;
  return out;
}
