// 공식 활동 real — 검색 (소윤 GET /v1/activities/search) · 분야별·활동 페이지·담기 (재현 #55·#58). 전부 Claude 안 부름. 검색 2글자부터, 최대 5개는 서버가
// 응답 모양은 자동 생성 타입 (app-types, #47 재생성 12/27)
import { api, unwrap } from '../client';
import { toActivityPage, toActivitySave, toActivitySearch, toGenreActivities, toSavedActivities } from '../mappers';
import type { ActivityRepo } from '../repositories';

export function createRealActivityRepo(client = api): ActivityRepo {
  return {
    async search(q) {
      return toActivitySearch(await unwrap(client.GET('/v1/activities/search', { params: { query: { q } } })));
    },
    async page(activityId, { group, cursor } = {}) {
      const query = { ...(group ? { group } : {}), ...(cursor ? { cursor } : {}) };
      return toActivityPage(await unwrap(client.GET('/v1/activities/{activity_id}/page', { params: { path: { activity_id: activityId }, query } })));
    },
    async save(activityId, notify) {
      return toActivitySave(await unwrap(client.PUT('/v1/activities/{activity_id}/save', { params: { path: { activity_id: activityId } }, body: { notify } })));
    },
    async unsave(activityId) {
      return toActivitySave(await unwrap(client.DELETE('/v1/activities/{activity_id}/save', { params: { path: { activity_id: activityId } } })));
    },
    async saved() {
      return toSavedActivities(await unwrap(client.GET('/v1/activities/saved')));
    },
    async byGenre(genre) {
      return toGenreActivities(await unwrap(client.GET('/v1/activities/by-genre', { params: { query: { genre } } })));
    },
  };
}
