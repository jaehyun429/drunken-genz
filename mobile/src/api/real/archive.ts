// 보관소 real — Supabase experience 를 읽기만 (P2-T4). 쓰기(insert·update·delete)는 여기 없다
import { ARCHIVE_PAGE_SIZE } from '@/constants/limits';

import { AppError } from '../AppError';
import { makeArchiveCursor, nextPageFilter, parseArchiveCursor } from '../archiveCursor';
import { toMyExperience } from '../dbMappers';
import type { ArchiveRepo } from '../repositories';
import { getDb, unwrapDb, unwrapDbMaybe, type Db } from '../supabase';

// db 는 테스트에서 가짜 builder 를 넣으려고 인자로 받는다
export function createRealArchiveRepo(db: () => Db = getDb, pageSize = ARCHIVE_PAGE_SIZE): ArchiveRepo {
  return {
    async listMine({ userId, cursor }) {
      // "내 것만"을 쿼리에도 건다 — RLS 가 나중에 남의 공개 행을 허용해도 보관소에 안 섞이게
      let query = db().from('experience').select('*').eq('user_id', userId);
      if (cursor) query = query.or(nextPageFilter(parseArchiveCursor(cursor)));
      const rows = unwrapDb(
        await query.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(pageSize),
      );
      const last = rows.at(-1);
      // 꽉 찬 쪽이면 다음이 있을 수 있음. created_at 은 받은 글자 그대로 cursor 에
      return { items: rows.map(toMyExperience), nextCursor: rows.length === pageSize && last ? makeArchiveCursor(last) : null };
    },
    async getMine({ userId, id }) {
      const row = unwrapDbMaybe(await db().from('experience').select('*').eq('id', id).eq('user_id', userId).maybeSingle());
      if (!row) throw new AppError('NOT_FOUND', '내 경험 아님 또는 없음');
      return toMyExperience(row);
    },
  };
}
