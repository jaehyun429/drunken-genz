// 저장소 고르는 곳 한 곳 (ROADMAP P2-T11). 훅은 `repos.<영역>` 만 부른다
//   - 진짜 세션 (배포 빌드는 늘 이쪽): createRealRepos. 서버가 아직 없는 것은 real/notReady.ts — 가짜 데이터를 보여주지 않는다 (01/02)
//   - 가짜 세션 (개발 빌드에서 EXPO_PUBLIC_DEV_SESSION 이 real 이 아닐 때): mock 전부
import { SESSION_MODE } from '@/auth/sessionMode';

import { createWebAccountRepo } from './local/account';
import { createLocalPublishDefaultRepo } from './local/publishDefault';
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
import { createNotReadyCardHelpRepo, createNotReadyProfileRepo, createNotReadyRecordAiRepo } from './real/notReady';
import { createRealPiiRepo } from './real/pii';
import { createRealPublishRepo } from './real/publish';
import { createRealQaRepo, createRealReportRepo } from './real/qa';
import { createRealQuestionRepo } from './real/questions';
import type { Repos } from './repositories';

function createRealRepos(): Repos {
  return {
    account: createWebAccountRepo(), // TODO(소윤·재현): 삭제 API 가 없어 웹 요청 페이지로 (B-28)
    home: createRealHomeRepo(), // 홈 이번 주 체크·미뤄둔 경험 Supabase 직접 (N6)
    myProfile: createRealMyProfileRepo(), // 내 프로필 Supabase 직접 (N5)
    inbox: createRealInboxRepo(), // 알림함 Supabase 직접, read 만 씀 (N4)
    settings: createRealNotificationSettingsRepo(), // 알림 설정·리마인드 Supabase 직접 (N2·N3)
    archive: createRealArchiveRepo(), // P2-T4: 내 경험 읽기만
    cards: createRealCardRepo(), // 서버 /cards·/related(💰 LLM 재정렬)·/reactions·/search (12/27)
    cardHelp: createNotReadyCardHelpRepo(), // TODO(재현·소윤): 도움이 됐어요 = 담기, 닿은 곳 (POL-36)
    logs: createRealLogRepo(), // 회차 기록 Supabase 직접 (REC-09·09a)
    myQuestions: createRealMyQuestionsRepo(), // P2-T6: 질문 목록 읽기 (Claude 안 부름)
    // P2-T6: 💰 regenerate·retry 는 Claude 호출. real 세션이면 서버로 (서버 주소 EXPO_PUBLIC_API_URL)
    questions: createRealQuestionRepo(),
    analysis: createRealAnalysisRepo(), // 서버 /analysis·/feedback·/criteria/* (12/28 main #53·#54·#58). 💰 처음·다시 분석·새 문장
    publish: createRealPublishRepo(), // 서버 /publish/* (12/27). Claude 안 부름
    publishDefault: createLocalPublishDefaultRepo(), // TODO(소윤): DB 칸이 생길 때까지 이 기기에만 (B-24)
    activities: createRealActivityRepo(), // GET /activities/search (Claude 안 부름)
    pii: createRealPiiRepo(), // POST /pii-check (정규식, Claude 안 부름)
    profiles: createNotReadyProfileRepo(), // TODO(소윤): 서버 미구현 GET /profiles/{id}
    recordAi: createNotReadyRecordAiRepo(), // TODO(소윤): 서버 미구현 /summarize·/flow-summary
    qa: createRealQaRepo(), // 소윤 /qa·/answer·/curious·/helpful (12/29 Q&A Q1). Claude 안 부름
    reports: createRealReportRepo(), // 소윤 /reports·/reports/{id} (12/29)
  };
}

// mock 은 개발 빌드의 가짜 세션에서만. require 가 __DEV__ 안에 있어야 배포 번들에서 파일째 빠진다 (import 로 바꾸지 않기)
function createDevMockRepos(): Repos | null {
  if (__DEV__ && SESSION_MODE.kind === 'fake') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('./mock') as typeof import('./mock')).createMockRepos();
  }
  return null;
}

export const repos: Repos = createDevMockRepos() ?? createRealRepos();

export type { Repos } from './repositories';
export { AppError, errorText, isAppError, withDevCode } from './AppError';
