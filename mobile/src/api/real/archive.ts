// 보관소 real — Supabase experience (내 것만). 읽기 P2-T4, 저장·수정 P2-T5a. 삭제는 T5b
import { ARCHIVE_PAGE_SIZE, EXPERIENCE_BRIEF_MAX } from '@/constants/limits';

import { AppError, versionConflict } from '../AppError';
import { makeArchiveCursor, nextPageFilter, parseArchiveCursor } from '../archiveCursor';
import { toExperienceWrite, toMyExperience, toMyExperienceBrief } from '../dbMappers';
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
    async listBrief({ userId }) {
      const rows = unwrapDb(
        await db()
          .from('experience')
          .select('id, activity_name, genre, status, visibility, period_start, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .limit(EXPERIENCE_BRIEF_MAX),
      );
      return rows.map(toMyExperienceBrief);
    },
    async getMine({ userId, id }) {
      const row = unwrapDbMaybe(await db().from('experience').select('*').eq('id', id).eq('user_id', userId).maybeSingle());
      if (!row) throw new AppError('NOT_FOUND', '내 경험 아님 또는 없음');
      return toMyExperience(row);
    },
    async createMine({ input }) {
      // user_id·id 는 안 보냄 (DB 기본값). 저장 웹훅은 DB 트리거가 — 지금은 Vault 가 비어 서버를 안 부름 (12/27)
      const row = unwrapDb(await db().from('experience').insert(toExperienceWrite(input)).select('*').single());
      return toMyExperience(row);
    },
    async updateMine({ userId, id, input, lastUpdatedAt }) {
      // updated_at 은 받은 글자 그대로 비교 (Date 로 바꾸면 마이크로초가 잘려 늘 충돌). DB 트리거가 내용이 바뀔 때 updated_at 을 새로 씀
      const rows = unwrapDb(
        await db()
          .from('experience')
          .update(toExperienceWrite(input))
          .eq('id', id)
          .eq('user_id', userId)
          .eq('updated_at', lastUpdatedAt)
          .select('*'),
      );
      const row = rows[0];
      if (!row) throw versionConflict(); // 0행 = 그 사이 바뀜 (또는 지워짐·남의 것)
      return toMyExperience(row);
    },
    async setPinned({ userId, id, pinned }) {
      const rows = unwrapDb(await db().from('experience').update({ pinned }).eq('id', id).eq('user_id', userId).select('id'));
      if (!rows.length) throw new AppError('NOT_FOUND', '내 경험 아님 또는 없음');
    },
    async deleteMine({ userId, id }) {
      const rows = unwrapDb(await db().from('experience').delete().eq('id', id).eq('user_id', userId).select('id'));
      if (!rows.length) throw new AppError('NOT_FOUND', '내 경험 아님 또는 없음');
    },
  };
}
