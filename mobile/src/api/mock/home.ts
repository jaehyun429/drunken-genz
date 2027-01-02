// 홈 mock — 이번 주: 진행 중 2개(하나는 회차 있음) + 오늘 만든 기록 1개
import type { HomeRepo } from '../repositories';

import { mockDelay } from './config';

export function createMockHomeRepo(): HomeRepo {
  return {
    async week({ since, sinceDate }) {
      await mockDelay();
      const now = new Date().toISOString();
      return {
        experiences: [
          { id: 'exp-2', activityName: '연구실 학부연구생', status: 'in_progress', createdAt: '2026-11-01T09:00:00Z' },
          { id: 'exp-3', activityName: '동아리 운영진', status: 'in_progress', createdAt: '2026-10-01T09:00:00Z' },
          { id: 'exp-new', activityName: '오늘 쓴 기록', status: 'done', createdAt: now > since ? now : since },
        ],
        logs: [{ experienceId: 'exp-3', logDate: sinceDate }],
      };
    },
  };
}
