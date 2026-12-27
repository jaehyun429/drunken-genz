// 공식 활동 검색 real (소윤, GET /v1/activities/search). Claude 안 부름. 2글자부터, 최대 5개는 서버가
// 웹(localhost)은 서버 CORS 허용 전까지 NETWORK — 화면이 "검색에 실패했어요"로 받는다 (12/27)
import { api, unwrap } from '../client';
import { toActivitySearch } from '../mappers';
import type { ActivitySearchResponseRaw } from '../manual-types';
import type { ActivityRepo } from '../repositories';

export function createRealActivityRepo(client = api): ActivityRepo {
  return {
    async search(q) {
      // app-types 에 응답 모양이 아직 없어서 손 타입 (manual-types, #41 뒤 재생성 대기)
      const raw = (await unwrap(client.GET('/v1/activities/search', { params: { query: { q } } }))) as unknown as ActivitySearchResponseRaw;
      return toActivitySearch(raw);
    },
  };
}
