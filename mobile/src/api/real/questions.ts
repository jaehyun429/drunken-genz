// 질문 서버 real (재현, P2-T6). 💰 regenerate·retry 는 Claude 를 부른다 — real 에서 누르는 건 하영 OK 뒤에만
import { api, unwrap } from '../client';
import { toAnswerResult, toBatchStarted } from '../mappers';
import type { QuestionRepo } from '../repositories';

export function createRealQuestionRepo(client = api): QuestionRepo {
  return {
    // 202 BatchStarted. 이미 생성 중이면 그 batch (note "이미 생성 중"). 24시간 1번 넘으면 429 QUESTION_REGEN_LIMIT
    async regenerate(experienceId) {
      return toBatchStarted(await unwrap(client.POST('/v1/questions/regenerate', { body: { experience_id: experienceId } })));
    },
    // 마지막 batch 가 connection 실패일 때만. batch 가 없으면 404 NOT_FOUND, 다른 상태면 400 VALIDATION_FAILED
    async retry(experienceId) {
      return toBatchStarted(await unwrap(client.POST('/v1/questions/retry', { body: { experience_id: experienceId } })));
    },
    async answer(questionId, text) {
      return toAnswerResult(await unwrap(client.POST('/v1/questions/{question_id}/answer', { params: { path: { question_id: questionId } }, body: { text } })));
    },
  };
}
