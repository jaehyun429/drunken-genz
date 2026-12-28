// 공식 활동 검색 real (소윤, GET /v1/activities/search). Claude 안 부름. 2글자부터, 최대 5개는 서버가
// 응답 모양은 자동 생성 타입 (app-types, #47 재생성 12/27)
import { api, unwrap } from '../client';
import { toActivitySearch, toGenreActivities } from '../mappers';
import type { ActivityRepo } from '../repositories';

export function createRealActivityRepo(client = api): ActivityRepo {
  return {
    async search(q) {
      return toActivitySearch(await unwrap(client.GET('/v1/activities/search', { params: { query: { q } } })));
    },
    async byGenre(genre) {
      return toGenreActivities(await unwrap(client.GET('/v1/activities/by-genre', { params: { query: { genre } } })));
    },
  };
}
