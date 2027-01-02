// 내 프로필 편집 순수 함수 (N5, PRF-⑩) — 테스트 profileForm.test.ts
import { NICKNAME_MAX, NICKNAME_MIN, PROFILE_BIO_MAX, PROFILE_GRADE_MAX, PROFILE_MAJOR_MAX, PROFILE_SCHOOL_MAX } from '@/constants/limits';
import type { MyProfile, MyProfilePatch } from '@/models';

import { nicknameProblem, normalizeNickname } from './nickname';

export type ShowKey = keyof MyProfile['show'];
export type ProfileForm = { nickname: string; school: string; majorField: string; grade: string; bio: string; show: MyProfile['show'] };

export const SHOW_LABELS: Record<ShowKey, string> = { school: '학교', major: '전공 계열', grade: '학년', bio: '공개용 한 문장', qa: 'Q&A 기록' };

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

// 값 칸 ↔ 공개 칸 (받은 질문 qa 는 값 칸 없음)
const VALUE_OF: Partial<Record<ShowKey, 'school' | 'majorField' | 'grade' | 'bio'>> = { school: 'school', major: 'majorField', grade: 'grade', bio: 'bio' };
const text = (v: string) => (v.trim() ? v.trim() : null);

// 스위치를 누를 수 있나. 학교 인증 전엔 켜기만 잠금(이미 켜진 건 끌 수 있음) — 프로필 화면과 편집이 같은 규칙
export const canToggleShow = (verified: boolean, on: boolean) => verified || on;
export const IDENTIFIABLE_NOTICE = '학교·전공·학년을 모두 공개하면 알아볼 수 있어요\n같은 학과 사람이 적다면 하나는 비공개로 두는 걸 권해요';

// 값이 없는 칸은 공개도 꺼짐 (값이 없는데 공개 켜짐 X — 12/29 하영)
export function effectiveShow(f: ProfileForm): MyProfile['show'] {
  const show = { ...f.show };
  for (const [k, field] of Object.entries(VALUE_OF) as [ShowKey, 'school' | 'majorField' | 'grade' | 'bio'][]) if (!text(f[field])) show[k] = false;
  return show;
}

// 바꾼 칸만 (아무것도 안 바꿨으면 빈 객체). 비운 칸은 null 로 명시 — 빼면 DB 옛 값이 남음
export function profilePatch(before: MyProfile, f: ProfileForm): MyProfilePatch {
  const out: MyProfilePatch = {};
  const nickname = normalizeNickname(f.nickname);
  if (nickname !== before.nickname) out.nickname = nickname;
  if (text(f.school) !== before.school) out.school = text(f.school);
  if (text(f.majorField) !== before.majorField) out.majorField = text(f.majorField);
  if (text(f.grade) !== before.grade) out.grade = text(f.grade);
  if (text(f.bio) !== before.bio) out.bio = text(f.bio);
  const want = effectiveShow(f);
  const show = (Object.keys(want) as ShowKey[]).filter((k) => want[k] !== before.show[k]);
  if (show.length) out.show = Object.fromEntries(show.map((k) => [k, want[k]]));
  return out;
}

// 한 문장 선택지 (PRF-02, 확정표 26.1): 직접 못 쓰고, 분석에서 확인한 공개용 문장만. 빈 글자 = 안 씀
// 예전에 적었거나 그 뒤 분석 문장이 바뀐 것은 지우지 않고 '지금 쓰는 문장'으로 남김 (바꾸면 다시 못 고름)
export type BioOption = { value: string; label: string; sub?: string };
export function bioOptions(saved: string | null, confirmed: string | null): BioOption[] {
  const out: BioOption[] = [];
  if (confirmed) out.push({ value: confirmed, label: confirmed, sub: '분석에서 확인한 문장' });
  if (saved && saved !== confirmed) out.push({ value: saved, label: saved, sub: '지금 쓰는 문장' });
  return out.length ? [...out, { value: '', label: '문장 안 쓰기' }] : [];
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
