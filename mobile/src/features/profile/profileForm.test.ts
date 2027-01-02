import { describe, expect, it } from '@jest/globals';

import { confirmedPublicText, toProfileUpdate } from '@/api/dbMappers';
import type { MyProfile } from '@/models';

import { bioOptions, canToggleShow, fieldState, formFromProfile, identifiable, profilePatch, profileProblems } from './profileForm';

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
      show: { major: true, school: false }, // 학교를 비워서 학교 공개도 꺼짐
    });
  });

  it('값 있음 → 비움 → 저장 → null (DB 로도 null), 안 건드린 칸은 patch 에 없음', () => {
    const full: MyProfile = { ...p, school: '충남대', majorField: '공학계열', grade: '4', show: { ...p.show, school: false } };
    const f = formFromProfile(full);
    const patch = profilePatch(full, { ...f, school: '', majorField: '   ', grade: '' });
    expect(patch).toEqual({ school: null, majorField: null, grade: null });
    expect(toProfileUpdate(patch)).toEqual({ school: null, major_field: null, grade: null });
    expect(profilePatch(full, { ...f, school: '' })).toEqual({ school: null });
  });

  it('값을 비우면 공개도 꺼짐 (값 없는데 공개 X)', () => {
    const shown: MyProfile = { ...p, school: '충남대', show: { ...p.show, school: true } };
    expect(profilePatch(shown, { ...formFromProfile(shown), school: '' })).toEqual({ school: null, show: { school: false } });
    expect(toProfileUpdate({ school: null, show: { school: false } })).toEqual({ school: null, show_school: false });
  });

  it('검사: 닉네임 2~10자, 학교 40자', () => {
    const f = formFromProfile(p);
    expect(profileProblems(f)).toEqual({});
    expect(profileProblems({ ...f, nickname: '가' }).nickname).toMatch('2~10');
    expect(profileProblems({ ...f, school: 'ㄱ'.repeat(41) }).school).toMatch('40');
  });

  it('한 문장: 분석에서 확인한(맞아요·수정) 공개용 문장만 고를 수 있음', () => {
    const c = { private: '나만', public: '공개용', edited_public: null };
    expect(confirmedPublicText({ ...c, feedback: 'yes' })).toBe('공개용');
    expect(confirmedPublicText({ ...c, feedback: 'edit', edited_public: '고친 것' })).toBe('고친 것');
    for (const feedback of ['later', null, 'no']) expect(confirmedPublicText({ ...c, feedback })).toBeNull();
    expect(confirmedPublicText(null)).toBeNull();

    expect(bioOptions(null, null)).toEqual([]); // 고를 게 없음 → 안내
    expect(bioOptions(null, '공개용').map((o) => o.value)).toEqual(['공개용', '']);
    expect(bioOptions('공개용', '공개용').map((o) => o.value)).toEqual(['공개용', '']);
    expect(bioOptions('예전 문장', '공개용').map((o) => o.value)).toEqual(['공개용', '예전 문장', '']);
    expect(bioOptions('예전 문장', null).map((o) => o.value)).toEqual(['예전 문장', '']);
  });

  it('닉네임은 저장 전에 다듬음', () => {
    expect(profilePatch(p, { ...formFromProfile(p), nickname: ' 하  영 ' })).toEqual({ nickname: '하 영' });
    expect(profilePatch(p, { ...formFromProfile(p), nickname: ' 하영 ' })).toEqual({});
  });

  it('셋 다 공개면 특정될 수 있음, 공개/나만/미입력', () => {
    expect(identifiable({ ...p.show, major: true, grade: true })).toBe(true);
    expect(identifiable(p.show)).toBe(false);
    expect(fieldState(null, true)).toBe('empty');
    expect(fieldState('수원대', false)).toBe('private');
    expect(fieldState('수원대', true)).toBe('public');
  });

  it('학교 인증 전: 켜기만 잠금, 끄기는 됨', () => {
    expect([canToggleShow(false, false), canToggleShow(false, true), canToggleShow(true, false)]).toEqual([false, true, true]);
  });

  it('DB 로 — 앱이 쓸 수 있는 칸만 (school_verified 없음)', () => {
    expect(toProfileUpdate({ nickname: ' 하영 ', bio: '', show: { qa: false } })).toEqual({ nickname: '하영', bio: null, show_qa: false });
  });
});
