// "앞으로 쓰는 모든 글에 같은 공개 범위" mock (결정표 8-2). 메모리에만 — 앱을 끄면 사라짐
// real 세션은 기기 저장(local/publishDefault.ts)을 씀 (명세_차이 B-24)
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
