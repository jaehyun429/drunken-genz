// 연락처 검사 real (소윤, POST /v1/pii-check). 서버는 정규식만 — Claude 안 부름 (server/app/pii.py find·strip, 12/28 확인) → 💰 아님
import { api, unwrap } from '../client';
import { toPiiCheck } from '../mappers';
import type { PiiRepo } from '../repositories';

export function createRealPiiRepo(client = api): PiiRepo {
  return {
    async check(text) {
      return toPiiCheck(await unwrap(client.POST('/v1/pii-check', { body: { text } })));
    },
  };
}
