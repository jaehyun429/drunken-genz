// 내 질문 목록 real — Supabase question·question_batch 읽기만 (P2-T6). Claude 안 부름
// RLS 가 내 것만 보여주지만 쿼리에도 user_id 를 건다 (보관소와 같은 원칙)
import { AppError } from '../AppError';
import { toMyQuestion, toQuestionBatch } from '../dbMappers';
import type { MyQuestionsRepo } from '../repositories';
import { getDb, unwrapDb, unwrapDbMaybe, type Db } from '../supabase';

export function createRealMyQuestionsRepo(db: () => Db = getDb): MyQuestionsRepo {
  return {
    async forExperience({ userId, experienceId }) {
      const [experience, batch, questions] = await Promise.all([
        db().from('experience').select('created_at').eq('id', experienceId).eq('user_id', userId).maybeSingle(),
        db()
          .from('question_batch')
          .select('*')
          .eq('experience_id', experienceId)
          .eq('user_id', userId)
          .order('generation', { ascending: false })
          .limit(1)
          .maybeSingle(),
        db()
          .from('question')
          .select('*')
          .eq('experience_id', experienceId)
          .eq('user_id', userId)
          .order('created_at', { ascending: true })
          .order('id', { ascending: true }),
      ]);
      const exp = unwrapDbMaybe(experience);
      if (!exp) throw new AppError('NOT_FOUND', '내 경험 아님 또는 없음');
      const batchRow = unwrapDbMaybe(batch);
      return {
        experienceCreatedAt: exp.created_at,
        batch: batchRow ? toQuestionBatch(batchRow) : null,
        questions: unwrapDb(questions).map(toMyQuestion),
      };
    },
  };
}
