// 내 프로필 편집 순수 함수 (N5, PRF-⑩) — 테스트 profileForm.test.ts
import { NICKNAME_MAX, NICKNAME_MIN, PROFILE_BIO_MAX, PROFILE_GRADE_MAX, PROFILE_MAJOR_MAX, PROFILE_SCHOOL_MAX } from '@/constants/limits';
import type { MyProfile, MyProfilePatch } from '@/models';

import { nicknameProblem } from './nickname';

export type ShowKey = keyof MyProfile['show'];
export type ProfileForm = { nickname: string; school: string; majorField: string; grade: string; bio: string; show: MyProfile['show'] };

export const SHOW_LABELS: Record<ShowKey, string> = { school: '학교', major: '전공', grade: '학년', bio: '한 문장', qa: '받은 질문·답변' };

export function formFromProfile(p: MyProfile): ProfileForm {
  return { nickname: p.nickname, school: p.school ?? '', majorField: p.majorField ?? '', grade: p.grade ?? '', bio: p.bio ?? '', show: { ...p.show } };
}

const len = (s: string) => [...s.trim()].length;

// 칸별 문제 (없으면 빈 객체). 연락처 모양·중복은 DB 가 막음
export function profileProblems(f: ProfileForm): Partial<Record<'nickname' | 'school' | 'majorField' | 'grade' | 'bio', string>> {
  const out: Partial<Record<'nickname' | 'school' | 'majorField' | 'grade' | 'bio', string>> = {};
  if (nicknameProblem(f.nickname)) out.nickname = `닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자`;
  if (len(f.school) > PROFILE_SCHOOL_MAX) out.school = `${PROFILE_SCHOOL_MAX}자까지`;
  if (len(f.majorField) > PROFILE_MAJOR_MAX) out.majorField = `${PROFILE_MAJOR_MAX}자까지`;
  if (len(f.grade) > PROFILE_GRADE_MAX) out.grade = `${PROFILE_GRADE_MAX}자까지`;
  if (len(f.bio) > PROFILE_BIO_MAX) out.bio = `${PROFILE_BIO_MAX}자까지`;
  return out;
}

// 바꾼 칸만 (아무것도 안 바꿨으면 빈 객체)
export function profilePatch(before: MyProfile, f: ProfileForm): MyProfilePatch {
  const out: MyProfilePatch = {};
  const text = (v: string) => (v.trim() ? v.trim() : null);
  if (f.nickname.trim() !== before.nickname) out.nickname = f.nickname.trim();
  if (text(f.school) !== before.school) out.school = text(f.school);
  if (text(f.majorField) !== before.majorField) out.majorField = text(f.majorField);
  if (text(f.grade) !== before.grade) out.grade = text(f.grade);
  if (text(f.bio) !== before.bio) out.bio = text(f.bio);
  const show = (Object.keys(f.show) as ShowKey[]).filter((k) => f.show[k] !== before.show[k]);
  if (show.length) out.show = Object.fromEntries(show.map((k) => [k, f.show[k]]));
  return out;
}

// 학교·전공·학년을 다 보이게 하면 "특정될 수 있어요" (CLAUDE.md 8장)
export function identifiable(show: MyProfile['show']): boolean {
  return show.school && show.major && show.grade;
}

// 남에게 보일 때 표시 — 공개/나만/미입력 (화면이 '비공개'와 '미입력'을 다르게, CLAUDE.md 7장)
export function fieldState(value: string | null, shown: boolean): 'empty' | 'public' | 'private' {
  if (!value) return 'empty';
  return shown ? 'public' : 'private';
}
