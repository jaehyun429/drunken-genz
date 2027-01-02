// 홈 real — Supabase experience·experience_log 직접 (내 행만, N6). Claude 안 부름
import type { HomeRepo } from '../repositories';
import { getDb, unwrapDb, type Db } from '../supabase';

export function createRealHomeRepo(db: () => Db = getDb): HomeRepo {
  return {
    async week({ userId, since, sinceDate }) {
      const [exps, logs] = await Promise.all([
        db().from('experience').select('id, activity_name, status, created_at').eq('user_id', userId).or(`status.eq.in_progress,created_at.gte."${since}"`),
        db().from('experience_log').select('experience_id, log_date').eq('user_id', userId).gte('log_date', sinceDate),
      ]);
      return {
        experiences: unwrapDb(exps).map((e) => ({ id: e.id, activityName: e.activity_name, status: e.status, createdAt: e.created_at })),
        logs: unwrapDb(logs).map((l) => ({ experienceId: l.experience_id, logDate: l.log_date })),
      };
    },
  };
}
