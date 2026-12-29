// 내 프로필 real — Supabase profile 직접 (소윤 db/000·007, 명세 1.7). 내 행만, Claude 안 부름
import { AppError, fromDbError } from '../AppError';
import { toMyProfile, toProfileUpdate } from '../dbMappers';
import type { MyProfileRepo } from '../repositories';
import { getDb, unwrapDb, unwrapDbMaybe, type Db } from '../supabase';

export function createRealMyProfileRepo(db: () => Db = getDb): MyProfileRepo {
  return {
    async get(userId) {
      const row = unwrapDbMaybe(await db().from('profile').select('*').eq('user_id', userId).maybeSingle());
      if (!row) throw new AppError('NOT_FOUND', '내 profile 행 없음');
      return toMyProfile(row);
    },
    async update({ userId, patch }) {
      const write = toProfileUpdate(patch);
      const { data, error } = await db().from('profile').update(write).eq('user_id', userId).select('*').maybeSingle();
      if (error) throw fromDbError(error); // 23505 profile_nickname_unique → NICKNAME_TAKEN, 23514 → VALIDATION_FAILED
      return toMyProfile(unwrapDb({ data, error: null }));
    },
  };
}
