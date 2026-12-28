// 분석 real (재현 서버 ANA-01, main #53 분석 v3·#54 선택 기준·#58). 응답 모양은 자동 생성 타입 (app-types)
// 💰 POST /analysis 는 처음·다시 분석(force + 기록이 바뀜) 때만 서버가 Claude 를 부르고, 그 밖엔 저장된 결과
//    /analysis/feedback·/criteria/feedback 은 Claude 안 부름. /criteria/retry 는 부름 (하루 3회)
import { api, unwrap } from '../client';
import { toAnalysis, toCriteria, toFeedbackPattern } from '../mappers';
import type { AnalysisRepo } from '../repositories';

export function createRealAnalysisRepo(client = api): AnalysisRepo {
  return {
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
