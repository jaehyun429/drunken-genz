// 내 프로필 mock — 메모리에만. 닉네임 '중복'(띄어쓰기 달라도) 이면 NICKNAME_TAKEN 흉내
import type { MyProfile } from '@/models';
import type { Tables } from '@/types/supabase';

import { nicknameKey } from '@/features/profile/nickname';

import { AppError } from '../AppError';
import { myProfileRow } from '../__fixtures__/db';
import { toMyProfile, toProfileUpdate } from '../dbMappers';
import type { MyProfileRepo } from '../repositories';

import { mockDelay } from './config';

export function createMockMyProfileRepo(): MyProfileRepo {
  let row: Tables<'profile'> = { ...myProfileRow };
  return {
    async get() {
      await mockDelay();
      return toMyProfile(row) satisfies MyProfile;
    },
    async update({ patch }) {
      await mockDelay();
      const write = toProfileUpdate(patch);
      if (write.nickname && nicknameKey(write.nickname) === '중복') throw new AppError('NICKNAME_TAKEN', 'mock');
      row = { ...row, ...write, updated_at: new Date().toISOString() };
      return toMyProfile(row);
    },
  };
}
