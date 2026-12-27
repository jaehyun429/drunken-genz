// 공개 카드 real (재현, 서버). 목록·상세·반응·검색은 Claude 안 부름. 관련 경험(POST /related)은 서버가 LLM 재정렬 → 💰 (캐시됨)
import { RELATED_PAGE_SIZE, RELATED_TIMEOUT_MS } from '@/constants/limits';

import { AppError } from '../AppError';

import { api, unwrap } from '../client';
import { toCardDetail, toCardPage, toReaction, toRelatedPage, toSearchResult } from '../mappers';
import type { CardRepo } from '../repositories';

export function createRealCardRepo(client = api): CardRepo {
  return {
    async list({ genre, roleFilter, cursor } = {}) {
      const query = { ...(genre ? { genre } : {}), ...(roleFilter ? { role_filter: roleFilter } : {}), ...(cursor ? { cursor } : {}) };
      return toCardPage(await unwrap(client.GET('/v1/cards', { params: { query } })));
    },
    async detail(experienceId) {
      return toCardDetail(await unwrap(client.GET('/v1/cards/{experience_id}', { params: { path: { experience_id: experienceId } } })));
    },
    async react({ experienceId, chip, note = null }) {
      return toReaction(await unwrap(client.POST('/v1/reactions', { body: { experience_id: experienceId, chip, note } })));
    },
    // 서버 규칙 (12/27 코드 확인): 내 카드·차단 관계는 빠짐, 유사도 0.55 미만은 버림(억지로 안 채움), 결과는 질문·filter 별로 related_cache 에 저장
    async related({ questionId, filter = 'all', cursor, limit = RELATED_PAGE_SIZE }) {
      const controller = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, RELATED_TIMEOUT_MS);
      try {
        return toRelatedPage(
          await unwrap(client.POST('/v1/related', { body: { question_id: questionId, filter, limit, ...(cursor ? { cursor } : {}) }, signal: controller.signal })),
        );
      } catch (e) {
        // 앱이 끊은 것 = 시간 초과. 빈 결과가 아니라 에러로 (화면이 다시 시도)
        if (timedOut) throw new AppError('NETWORK', `관련 경험 응답이 ${RELATED_TIMEOUT_MS / 1000}초를 넘음`, { details: { timeout: true } });
        throw e;
      } finally {
        clearTimeout(timer);
      }
    },
    async search({ q, group = 'all', cursor }) {
      return toSearchResult(await unwrap(client.GET('/v1/search', { params: { query: { q, group, ...(cursor ? { cursor } : {}) } } })));
    },
  };
}
