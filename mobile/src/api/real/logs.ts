// 회차 기록 real — Supabase experience_log (소윤 db/000). 읽기·쓰기 Claude 안 부름
import { LOG_SAVE_READY } from '@/constants/limits';

import { AppError, fromDbError, isAppError } from '../AppError';
import { toExperienceLog, toLogWrite } from '../dbMappers';
import type { LogRepo } from '../repositories';
import { getDb, unwrapDb, type Db } from '../supabase';

export function createRealLogRepo(db: () => Db = getDb, saveReady: boolean = LOG_SAVE_READY): LogRepo {
  return {
    saveReady,
    async listMine({ userId, experienceId }) {
      const rows = unwrapDb(
        await db()
          .from('experience_log')
          .select('*')
          .eq('experience_id', experienceId)
          .eq('user_id', userId)
          .order('log_date', { ascending: false })
          .order('created_at', { ascending: false }),
      );
      return rows.map(toExperienceLog);
    },
    async createMine({ id, experienceId, input }) {
      // 한 일을 담을 칸이 없어 그대로 보내면 한 일이 조용히 사라짐 → 막음 (B-14)
      if (!saveReady) throw new AppError('VALIDATION_FAILED', '회차 저장은 DB 변경 대기', { details: { field: 'did_chips' } });
      const { error } = await db().from('experience_log').insert(toLogWrite(id, experienceId, input));
      if (!error) return;
      const e = fromDbError(error);
      // 같은 id 가 이미 있음 = 앞서 보낸 게 저장됐음 (응답만 끊겼던 것) → 성공 (CLAUDE.md 6장 "재전송돼도 중복 안 생기게")
      if (isAppError(e) && e.code === 'DUPLICATE') return;
      throw e;
    },
  };
}
