// Supabase 행 → 앱 모델 (P2-T1 Supabase 절반). 예시는 __fixtures__/db.ts
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import * as fx from './__fixtures__/db';
import { toMyExperience, toMyProfile } from './dbMappers';

describe('내 경험', () => {
  it('camelCase, 보강글은 Record, 안 쓰는 칸은 안 나옴', () => {
    const e = toMyExperience(fx.myExperienceRow);
    expect(e).toMatchObject({
      id: 'exp-1',
      status: 'done',
      activityName: '동아리 홍보',
      periodStart: '2026-03',
      periodEnd: '2026-06',
      didNotes: { '포스터 제작': '마감이 밀려 범위를 줄였다' },
      conditions: { size: '2~5명' },
      visibility: 'private',
    });
    for (const hidden of ['embedding', 'masked', 'publishedSnapshot', 'photos', 'showOrg', 'userId', 'user_id']) {
      expect(e).not.toHaveProperty(hidden);
    }
  });

  it('진행 중: 끝 달 null, 공식 활동 + 기수', () => {
    expect(toMyExperience(fx.myInProgressRow)).toMatchObject({
      status: 'in_progress',
      periodEnd: null,
      officialActivityId: 'act-1',
      officialPeriod: 13,
      pinned: true,
    });
  });
});

describe('모르는 값·모양이 다른 jsonb', () => {
  let warn: ReturnType<typeof jest.spyOn>;
  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => warn.mockRestore());

  it("모르는 status·visibility 는 'unknown' + 칸 이름 경고", () => {
    const e = toMyExperience({ ...fx.myExperienceRow, status: 'started', visibility: 'friends' });
    expect(e.status).toBe('unknown');
    expect(e.visibility).toBe('unknown');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('MyExperience.status = "started"'));
  });

  it('보강글이 객체가 아니면 {}, 글자 아닌 값은 뺌', () => {
    const e = toMyExperience({ ...fx.myExperienceRow, did_notes: ['배열'], situation_notes: { a: '한 줄', b: 3 } });
    expect(e.didNotes).toEqual({});
    expect(e.situationNotes).toEqual({ a: '한 줄' });
    expect(warn).toHaveBeenCalledTimes(2);
  });
});

describe('내 프로필', () => {
  it('공개 여부는 show 하나로 묶음', () => {
    expect(toMyProfile(fx.myProfileRow)).toEqual({
      userId: 'user-me',
      nickname: '하영',
      school: '수원대학교',
      majorField: null,
      grade: null,
      bio: null,
      schoolVerified: false,
      show: { school: true, major: false, grade: false, bio: false, qa: true },
      updatedAt: '2026-06-01T09:00:00Z',
    });
  });
});
