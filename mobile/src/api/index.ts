// 저장소 고르는 곳 한 곳 (ROADMAP P2-T11). 훅은 `repos.<영역>` 만 부른다
// 영역을 진짜 서버로 바꿀 때는 그 줄만 real 구현으로 (P2-T5~T10). 화면·훅은 안 바뀐다
//   - 서버 미구현 7개(profiles·recordAi·qa·reports)는 소윤 서버가 생길 때까지 mock
//   - 나머지도 서버 주소(EXPO_PUBLIC_API_URL)를 받기 전까지 mock (12/22)
// Supabase 직접 경로(내 데이터만)는 EXPO_PUBLIC_DEV_SESSION=real 이면 real, 가짜 세션이면 mock (P2-T4 부터)
import { SESSION_MODE } from '@/auth/sessionMode';

import { createLocalPublishDefaultRepo } from './local/publishDefault';
import { createMockRepos } from './mock';
import { createRealActivityRepo } from './real/activities';
import { createRealAnalysisRepo } from './real/analysis';
import { createRealArchiveRepo } from './real/archive';
import { createRealCardRepo } from './real/cards';
import { createRealHomeRepo } from './real/home';
import { createRealInboxRepo } from './real/inbox';
import { createRealLogRepo } from './real/logs';
import { createRealMyProfileRepo } from './real/myProfile';
import { createRealMyQuestionsRepo } from './real/myQuestions';
import { createRealNotificationSettingsRepo } from './real/notificationSettings';
import { createRealPiiRepo } from './real/pii';
import { createRealPublishRepo } from './real/publish';
import { createRealQaRepo, createRealReportRepo } from './real/qa';
import { createRealQuestionRepo } from './real/questions';
import type { Repos } from './repositories';

const mock = createMockRepos();
const real = SESSION_MODE.kind === 'real';

export const repos: Repos = {
  home: real ? createRealHomeRepo() : mock.home, // 홈 이번 주 체크·미뤄둔 경험 Supabase 직접 (N6)
  myProfile: real ? createRealMyProfileRepo() : mock.myProfile, // 내 프로필 Supabase 직접 (N5)
  inbox: real ? createRealInboxRepo() : mock.inbox, // 알림함 Supabase 직접, read 만 씀 (N4)
  settings: real ? createRealNotificationSettingsRepo() : mock.settings, // 알림 설정·리마인드 Supabase 직접 (N2·N3)
  archive: SESSION_MODE.kind === 'real' ? createRealArchiveRepo() : mock.archive, // P2-T4: 내 경험 읽기만
  cards: real ? createRealCardRepo() : mock.cards, // 서버 /cards·/related(💰 LLM 재정렬)·/reactions·/search (12/27)
  logs: real ? createRealLogRepo() : mock.logs, // 회차 기록 Supabase 직접 (REC-09·09a)
  myQuestions: SESSION_MODE.kind === 'real' ? createRealMyQuestionsRepo() : mock.myQuestions, // P2-T6: 질문 목록 읽기 (Claude 안 부름)
  // P2-T6: 💰 regenerate·retry 는 Claude 호출. real 세션이면 서버로 (서버 주소 EXPO_PUBLIC_API_URL)
  questions: SESSION_MODE.kind === 'real' ? createRealQuestionRepo() : mock.questions,
  analysis: real ? createRealAnalysisRepo() : mock.analysis, // 서버 /analysis·/feedback·/criteria/* (12/28 main #53·#54·#58). 💰 처음·다시 분석·새 문장
  publish: real ? createRealPublishRepo() : mock.publish, // 서버 /publish/* (12/27). Claude 안 부름
  publishDefault: real ? createLocalPublishDefaultRepo() : mock.publishDefault, // TODO(소윤): DB 칸이 생길 때까지 이 기기에만 (B-24)
  activities: SESSION_MODE.kind === 'real' ? createRealActivityRepo() : mock.activities, // GET /activities/search (Claude 안 부름)
  pii: real ? createRealPiiRepo() : mock.pii, // POST /pii-check (정규식, Claude 안 부름)
  profiles: mock.profiles, // TODO(소윤): 서버 미구현 GET /profiles/{id}
  recordAi: mock.recordAi, // TODO(소윤): 서버 미구현 /summarize·/flow-summary
  qa: real ? createRealQaRepo() : mock.qa, // 소윤 /qa·/answer·/curious·/helpful (12/29 Q&A Q1). Claude 안 부름
  reports: real ? createRealReportRepo() : mock.reports, // 소윤 /reports·/reports/{id} (12/29)
};

export type { Repos } from './repositories';
export { AppError, errorText, isAppError } from './AppError';
