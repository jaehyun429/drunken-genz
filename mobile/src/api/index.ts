// 저장소 고르는 곳 한 곳 (ROADMAP P2-T11). 훅은 `repos.<영역>` 만 부른다
// 영역을 진짜 서버로 바꿀 때는 그 줄만 real 구현으로 (P2-T5~T10). 화면·훅은 안 바뀐다
//   - 서버 미구현 7개(profiles·recordAi·qa·reports)는 소윤 서버가 생길 때까지 mock
//   - 나머지도 서버 주소(EXPO_PUBLIC_API_URL)를 받기 전까지 mock (12/22)
// Supabase 직접 경로 저장소는 초대가 오면 여기에 추가
import { createMockRepos } from './mock';
import type { Repos } from './repositories';

const mock = createMockRepos();

export const repos: Repos = {
  cards: mock.cards, // TODO(P2-T7): real — GET /cards·/cards/{id}·/search, POST /reactions·/related
  questions: mock.questions, // TODO(P2-T6): real — /questions/regenerate·/retry·/{id}/answer
  analysis: mock.analysis, // TODO(P2-T9): real — /analysis·/analysis/feedback
  publish: mock.publish, // TODO(P2-T8): real — /publish/*
  activities: mock.activities, // TODO(P2-T5): real — GET /activities/search
  pii: mock.pii, // TODO(P2-T5): real — POST /pii-check
  profiles: mock.profiles, // TODO(소윤): 서버 미구현 GET /profiles/{id}
  recordAi: mock.recordAi, // TODO(소윤): 서버 미구현 /summarize·/flow-summary
  qa: mock.qa, // TODO(소윤): 서버 미구현 /qa·/qa/{id}/answer·/helpful
  reports: mock.reports, // TODO(소윤): 서버 미구현 /reports
};

export type { Repos } from './repositories';
export { AppError, isAppError } from './AppError';
