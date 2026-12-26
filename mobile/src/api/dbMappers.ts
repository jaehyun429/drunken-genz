// Supabase 행(snake_case) → 앱 모델 (ROADMAP P2-T1 Supabase 절반). 순수 함수만
// 행 타입은 자동 생성 src/types/supabase.ts — 컬럼이 바뀌면 여기서 컴파일 에러가 난다
import { EXPERIENCE_STATUSES, VISIBILITIES, pickEnum, type MyExperience, type MyProfile } from '@/models';
import type { Json, Tables } from '@/types/supabase';

export type ExperienceRow = Tables<'experience'>;
export type ProfileRow = Tables<'profile'>;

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
