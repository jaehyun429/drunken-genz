// 분석 real (재현 서버 ANA-01, main #53 분석 v3·#54 선택 기준·#58). 응답 모양은 자동 생성 타입 (app-types)
// 💰 POST /analysis 는 처음·다시 분석(force + 기록이 바뀜) 때만 서버가 Claude 를 부르고, 그 밖엔 저장된 결과
//    /analysis/feedback·/criteria/feedback 은 Claude 안 부름. /criteria/retry 는 부름 (하루 3회)
import { fromDbError } from '../AppError';
import { api, unwrap } from '../client';
import { confirmedPublicText, publicCriteriaText, toAnalysisPreview } from '../dbMappers';
import { toAnalysis, toCriteria, toFeedbackPattern } from '../mappers';
import type { AnalysisRepo } from '../repositories';
import { getDb, type Db } from '../supabase';

export function createRealAnalysisRepo(client = api, db: () => Db = getDb): AnalysisRepo {
  return {
    // 홈 카드: 서버를 안 부르고 DB 만 (내 데이터, CLAUDE.md 3장). 저장된 분석이 없으면 analyzed false
    async preview({ userId }) {
      const [run, patterns, experiences, logs] = await Promise.all([
        db().from('analysis_run').select('user_id').eq('user_id', userId).maybeSingle(),
        db().from('analysis_pattern').select('text, edited_text, hidden, excluded, reask, evidence').eq('user_id', userId).eq('hidden', false),
        db().from('experience').select('id', { count: 'exact', head: true }).eq('user_id', userId),
        db().from('experience_log').select('id', { count: 'exact', head: true }).eq('user_id', userId),
      ]);
      const err = run.error ?? patterns.error ?? experiences.error ?? logs.error;
      if (err) throw fromDbError(err);
      return toAnalysisPreview({ recordCount: (experiences.count ?? 0) + (logs.count ?? 0), analyzed: run.data != null, patterns: patterns.data ?? [] });
    },
    async publicSentence({ userId }) {
      const { data, error } = await db().from('analysis_run').select('criteria').eq('user_id', userId).maybeSingle();
      if (error) throw fromDbError(error);
      return publicCriteriaText(data?.criteria);
    },
    async confirmedSentence({ userId }) {
      const { data, error } = await db().from('analysis_run').select('criteria').eq('user_id', userId).maybeSingle();
      if (error) throw fromDbError(error);
      return confirmedPublicText(data?.criteria);
    },
    async get({ force = false } = {}) {
      return toAnalysis(await unwrap(client.POST('/v1/analysis', { body: { force } })));
    },
    async feedback({ patternId, feedback, editedText = null }) {
      const body = { pattern_id: patternId, feedback, edited_text: feedback === 'edit' ? editedText : null };
      return toFeedbackPattern(await unwrap(client.POST('/v1/analysis/feedback', { body })));
    },
    async criteriaFeedback({ feedback, editedPrivate = null, editedPublic = null }) {
      const body = feedback === 'edit' ? { feedback, edited_private: editedPrivate, edited_public: editedPublic } : { feedback };
      return toCriteria((await unwrap(client.POST('/v1/analysis/criteria/feedback', { body }))).criteria);
    },
    async criteriaRetry() {
      return toCriteria((await unwrap(client.POST('/v1/analysis/criteria/retry'))).criteria);
    },
  };
}
