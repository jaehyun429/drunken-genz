// "앞으로 쓰는 모든 글에 같은 공개 범위" mock (결정표 8-2). 메모리에만 — 앱을 끄면 사라짐
// TODO(소윤): DB 칸이 생기면 real/publishDefault.ts 로 (명세_차이 B-24). real 세션에서도 지금은 이 mock 을 씀
import type { Visibility } from '@/models';

import type { PublishDefaultRepo } from '../repositories';

import { mockDelay } from './config';

export function createMockPublishDefaultRepo(): PublishDefaultRepo {
  const saved = new Map<string, Visibility>();
  return {
    async get(userId) {
      await mockDelay();
      return saved.get(userId) ?? null;
    },
    async set({ userId, visibility }) {
      await mockDelay();
      if (visibility) saved.set(userId, visibility);
      else saved.delete(userId);
    },
  };
}
