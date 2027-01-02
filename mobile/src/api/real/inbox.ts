// 알림함 real — Supabase notification (재현 db/001·002·005). 내 행만 읽고, read 칸만 바꿈. Claude 안 부름
import { INBOX_PAGE_SIZE } from '@/constants/limits';

import { makeArchiveCursor, nextPageFilter, parseArchiveCursor } from '../archiveCursor';
import { ownExperienceId, toInboxItem } from '../dbMappers';
import type { InboxRepo } from '../repositories';
import { getDb, unwrapDb, type Db } from '../supabase';

const COLUMNS = 'id, type, payload, count, read, created_at';

export function createRealInboxRepo(db: () => Db = getDb, pageSize = INBOX_PAGE_SIZE): InboxRepo {
  return {
    async list({ userId, cursor }) {
      let query = db().from('notification').select(COLUMNS).eq('user_id', userId);
      if (cursor) query = query.or(nextPageFilter(parseArchiveCursor(cursor)));
      const rows = unwrapDb(await query.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(pageSize));
      // 문구에 넣을 내 활동 이름 (한 번에 읽기). 지운 경험이면 이름 없이
      const ids = [...new Set(rows.map(ownExperienceId).filter((x): x is string => !!x))];
      const names = new Map<string, string>();
      if (ids.length) {
        const exps = unwrapDb(await db().from('experience').select('id, activity_name').eq('user_id', userId).in('id', ids));
        for (const e of exps) names.set(e.id, e.activity_name);
      }
      const last = rows[rows.length - 1];
      return {
        items: rows.map((r) => toInboxItem(r, names.get(ownExperienceId(r) ?? '') ?? null)),
        nextCursor: rows.length === pageSize && last ? makeArchiveCursor(last) : null,
      };
    },
    async unreadCount(userId) {
      const { count, error } = await db().from('notification').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('read', false);
      if (error) unwrapDb({ data: null, error });
      return count ?? 0;
    },
    async setRead({ userId, ids, read }) {
      let query = db().from('notification').update({ read }).eq('user_id', userId);
      query = ids ? query.in('id', ids) : query.eq('read', !read);
      const { error } = await query;
      if (error) unwrapDb({ data: null, error });
    },
  };
}
