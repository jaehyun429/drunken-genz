// 내 profile 만들기 (P2-T3b): 23505·23514 를 제약 이름으로 나누는지. 메시지는 Postgres 가 실제로 주는 모양
import { describe, expect, it, jest } from '@jest/globals';

import { createMyProfile, type ProfileWrites } from './profile';

const pg = {
  nicknameTaken: { code: '23505', message: 'duplicate key value violates unique constraint "profile_nickname_unique"' },
  rowExists: { code: '23505', message: 'duplicate key value violates unique constraint "profile_pkey"' },
  lengthNew: { code: '23514', message: 'new row for relation "profile" violates check constraint "profile_nickname_length"' },
  lengthOld: { code: '23514', message: 'new row for relation "profile" violates check constraint "profile_nickname_check"' },
  contact: { code: '23514', message: 'new row for relation "profile" violates check constraint "profile_nickname_no_contact"' },
};

// insert 결과와 "내 행이 있는지"를 정해 둔 가짜 DB
function fakeDb(insertError: (typeof pg)[keyof typeof pg] | null, rowAfter: boolean) {
  const exists = jest.fn(async () => rowAfter);
  const insert = jest.fn(async (_nickname: string) => ({ error: insertError }));
  return { db: { insert, exists } satisfies ProfileWrites, insert, exists };
}

describe('내 profile 만들기', () => {
  it('성공: insert → 다시 읽어 있음', async () => {
    const { db, insert } = fakeDb(null, true);
    await expect(createMyProfile(db, '하영')).resolves.toBeUndefined();
    expect(insert).toHaveBeenCalledWith('하영');
  });

  it('⚠️ 남이 쓰는 닉네임(profile_nickname_unique)은 실패 — 저장됨으로 넘기지 않음', async () => {
    // 다시 읽기가 true 를 돌려줘도(다른 길로 행이 있더라도) 성공으로 바꾸면 안 된다
    const { db, exists } = fakeDb(pg.nicknameTaken, true);
    await expect(createMyProfile(db, '하영')).rejects.toMatchObject({
      code: 'NICKNAME_TAKEN',
      details: { constraint: 'profile_nickname_unique', field: 'nickname' },
    });
    expect(exists).not.toHaveBeenCalled();
  });

  it('내 행이 이미 있음(그 밖의 23505) → 성공으로 보고 다시 읽음', async () => {
    const { db, exists } = fakeDb(pg.rowExists, true);
    await expect(createMyProfile(db, '하영')).resolves.toBeUndefined();
    expect(exists).toHaveBeenCalledTimes(1);
  });

  it('그 밖의 23505 인데 다시 읽어도 없으면 실패', async () => {
    const { db } = fakeDb(pg.rowExists, false);
    await expect(createMyProfile(db, '하영')).rejects.toMatchObject({ code: 'UNKNOWN' });
  });

  it('글자 수: 새 이름(profile_nickname_length)·지금 DB 이름(profile_nickname_check) 둘 다', async () => {
    for (const error of [pg.lengthNew, pg.lengthOld]) {
      await expect(createMyProfile(fakeDb(error, false).db, '하영하영하영하영하영하영')).rejects.toMatchObject({
        code: 'VALIDATION_FAILED',
        details: { field: 'nickname', reason: 'nickname_length' },
      });
    }
  });

  it('연락처 모양(profile_nickname_no_contact)', async () => {
    await expect(createMyProfile(fakeDb(pg.contact, false).db, '01012345678')).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: { field: 'nickname', reason: 'nickname_contact', constraint: 'profile_nickname_no_contact' },
    });
  });
});
