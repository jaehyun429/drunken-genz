import { describe, expect, it } from '@jest/globals';

import { toProfileUpdate } from '@/api/dbMappers';
import type { MyProfile } from '@/models';

import { fieldState, formFromProfile, identifiable, profilePatch, profileProblems } from './profileForm';

const p: MyProfile = {
  userId: 'u',
  nickname: '하영',
  school: '수원대학교',
  majorField: null,
  grade: null,
  bio: null,
  schoolVerified: false,
  show: { school: true, major: false, grade: false, bio: false, qa: true },
  updatedAt: 't',
};

describe('프로필 편집', () => {
  it('안 바꾸면 빈 patch, 바꾼 칸만', () => {
    const f = formFromProfile(p);
    expect(profilePatch(p, f)).toEqual({});
    expect(profilePatch(p, { ...f, school: '  ', majorField: ' 공학계열 ', show: { ...f.show, major: true } })).toEqual({
      school: null,
      majorField: '공학계열',
      show: { major: true },
    });
  });

  it('검사: 닉네임 2~10자, 학교 40자', () => {
    const f = formFromProfile(p);
    expect(profileProblems(f)).toEqual({});
    expect(profileProblems({ ...f, nickname: '가' }).nickname).toMatch('2~10');
    expect(profileProblems({ ...f, school: 'ㄱ'.repeat(41) }).school).toMatch('40');
  });

  it('셋 다 공개면 특정될 수 있음, 공개/나만/미입력', () => {
    expect(identifiable({ ...p.show, major: true, grade: true })).toBe(true);
    expect(identifiable(p.show)).toBe(false);
    expect(fieldState(null, true)).toBe('empty');
    expect(fieldState('수원대', false)).toBe('private');
    expect(fieldState('수원대', true)).toBe('public');
  });

  it('DB 로 — 앱이 쓸 수 있는 칸만 (school_verified 없음)', () => {
    expect(toProfileUpdate({ nickname: ' 하영 ', bio: '', show: { qa: false } })).toEqual({ nickname: '하영', bio: null, show_qa: false });
  });
});
