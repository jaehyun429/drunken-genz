// 화면 정의 표 — ROUTING.md 4장(라우트 표)과 2장(흐름)을 코드로 옮긴 것. 화면 정보는 여기 한 곳에만 둔다 (ROADMAP P1-T4)
// 라우트를 바꾸면 ROUTING.md 를 먼저 고치고 이 표를 맞춘다.
// 뼈대 단계(P1)의 <ScreenStub> 이 이 표를 읽어 화면 ID·이름·데이터 출처·나가는 길 버튼을 그린다.

import { DEV_USER_ID } from '@/auth/session';

// 화면 키 (ROUTING 4장 행 하나 = 키 하나). 아래 SCREENS 표와 같은 순서
export type ScreenKey =
  | 'welcome'
  | 'login'
  | 'resetPassword'
  | 'onboardingProfile'
  | 'home'
  | 'archive'
  | 'explore'
  | 'profile'
  | 'record'
  | 'recordActivity'
  | 'recordGenre'
  | 'recordRole'
  | 'recordDid'
  | 'recordConditions'
  | 'recordFeelings'
  | 'recordOneLiner'
  | 'recordSaved'
  | 'experience'
  | 'experienceSummarize'
  | 'experienceQuestions'
  | 'experiencePublish'
  | 'experienceLogNew'
  | 'question'
  | 'questionAnswer'
  | 'card'
  | 'cardAsk'
  | 'cardQaAnswer'
  | 'cardHelp'
  | 'cardAnswerHelpful'
  | 'user'
  | 'report'
  | 'reportDeleted'
  | 'reach'
  | 'analysis'
  | 'notifications'
  | 'settings'
  | 'settingsAccount'
  | 'settingsAccountDelete'
  | 'settingsPublishDefault'
  | 'settingsNotifications'
  | 'settingsReminder'
  | 'search'
  | 'activity'
  | 'profileEdit'
  | 'export'
  | 'devGallery'
  | 'devLab3d';

// 표시 방식 (ROUTING 4장 머리말). 실제 적용은 레이아웃 options 에서 (P1-T5)
export type Presentation = 'tab' | 'push' | 'modal' | 'full' | 'sheet' | 'overlay';

// 데이터 출처: DB = Supabase 직접(RLS) / API = FastAPI / local = 폰 저장소 / auth = Supabase Auth
export type DataSource = {
  via: 'DB' | 'API' | 'local' | 'auth';
  detail: string;
  // 명세엔 있고 main 서버에 없는 API (ROUTING "(서버 미구현)") → 그 화면은 mock 유지
  missing?: true;
};

// 나가는 길 버튼 하나.
// - kind 'push'(기본) / 'replace': to 화면으로 이동. params 값이 '$이름' 이면 지금 화면이 받은 같은 이름의 param 을 넘긴다
// - kind 'back': 이전 화면으로 (모달·시트 닫기 포함)
export type Exit =
  | { label: string; kind?: 'push' | 'replace'; to: ScreenKey; params?: Record<string, string> }
  | { label: string; kind: 'back' };

export type ScreenDef = {
  // 기능명세서 화면 ID. 아직 대조 전이면 '❓' (ROUTING 8장)
  specId: string;
  name: string;
  // expo-router 경로 패턴. 그룹 폴더 (auth)·(app)·(tabs) 는 주소에 안 들어감
  route: string;
  presentation: Presentation;
  data: DataSource[];
  exits: Exit[];
  // 홈·보관소에 "3D 자리" 박스 (ROUTING 0.5, 3D 는 P5)
  placeholder3d?: true;
  // 화면 안 동작 메모 (리다이렉트·예외 등). ROUTING 4·6장
  notes?: string[];
};

// 뼈대에서 나가는 길 버튼이 쓰는 가짜 id. 실제 데이터는 P2 에서
export const MOCK_ID = {
  experience: 'exp-1',
  question: 'q-1',
  card: 'card-1',
  qa: 'qa-1',
  user: 'user-2',
  // 'wm-' 로 시작하면 더 적어보기 질문으로 본다 (redirects.ts isWriteMoreQuestion, 뼈대 mock 규칙)
  writeMoreQuestion: 'wm-1',
  me: DEV_USER_ID,
} as const;

// 공통으로 쓰는 버튼
const BACK: Exit = { label: '닫기·뒤로', kind: 'back' };

export const SCREENS: Record<ScreenKey, ScreenDef> = {
  // ---------- 4.1 인증·온보딩 ----------
  welcome: {
    specId: '❓', name: '시작', route: '/welcome', presentation: 'push',
    data: [],
    exits: [{ label: '로그인·가입', to: 'login' }],
  },
  login: {
    specId: '❓', name: '로그인·가입', route: '/login', presentation: 'push',
    data: [{ via: 'auth', detail: 'Supabase Auth 이메일+비밀번호 (P2-A 팀 베타, 카카오는 TODO(기획))' }],
    exits: [{ label: '가입 → 프로필 만들기', to: 'onboardingProfile' }],
    notes: ['가짜 세션: 비밀번호 wrong… = 틀림, 이메일에 taken = 이미 가입, confirm = 확인 메일 (LoginScreen)', 'real: __DEV__ 에서 앱을 켤 때 저장된 세션이 없으면 테스트 계정 자동 로그인 (P2-T3) — 이메일 로그인을 보려면 로그아웃 뒤'],
  },
  resetPassword: {
    specId: '❓', name: '새 비밀번호', route: '/reset-password', presentation: 'push',
    data: [{ via: 'auth', detail: 'Supabase Auth 링크 code → 로그인 → updateUser' }],
    exits: [{ label: '바꾸기 → 홈', to: 'home' }, { label: '링크 만료 → 메일 다시 받기', to: 'login' }],
    notes: ['가짜 세션: ?code=expired = 만료, 새 비밀번호 same… = 지금과 같음'],
  },
  onboardingProfile: {
    specId: 'PRF-⑨', name: '프로필 만들기 (닉네임 필수)', route: '/onboarding/profile', presentation: 'push',
    data: [{ via: 'DB', detail: 'profile insert' }],
    exits: [{ label: '완료 → 홈', kind: 'replace', to: 'home' }],
    notes: ['뒤로가기 없음 (로그아웃 버튼만)', 'P2-T3b: 닉네임 저장 → profile=true → 가드가 홈으로. real 은 DB insert, 가짜는 메모리'],
  },

  // ---------- 4.2 탭 ----------
  home: {
    specId: 'HOME-01', name: '홈', route: '/', presentation: 'tab', placeholder3d: true,
    data: [
      { via: 'DB', detail: 'experience · experience_log (주간 체크·미뤄둔 경험, 한국 시간 월요일 시작 — N6)' },
      { via: 'DB', detail: 'question 2개 (해볼 것·상상해보기 중 해봤어요 안 한 최신, TODO(기획))' },
      { via: 'DB', detail: 'notification 안 읽은 수' },
      { via: 'DB', detail: 'analysis_run · analysis_pattern + 기록 수 (분석 카드, Claude 안 부름)' },
      { via: 'local', detail: '임시저장 draft' },
    ],
    exits: [
      { label: '기록하기', to: 'record' },
      { label: '3D 블록 → 경험 상세', to: 'experience', params: { id: MOCK_ID.experience } },
      { label: '미뤄둔 경험: 쓰다 만 기록 → 이어쓰기', to: 'record' },
      { label: '미뤄둔 경험: 이번 주 안 쓴 진행 중 활동 → 회차 기록', to: 'experienceLogNew', params: { id: MOCK_ID.experience } },
      { label: '질문 카드', to: 'question', params: { id: MOCK_ID.question } },
      { label: '질문 더보기 → 탐색', to: 'explore', params: { experienceId: MOCK_ID.experience } },
      { label: '더 적어보기 → 답하기', to: 'questionAnswer', params: { id: MOCK_ID.writeMoreQuestion } },
      { label: '분석 카드', to: 'analysis' },
      { label: '알림', to: 'notifications' },
    ],
  },
  archive: {
    specId: 'ARC-01/03', name: '내 경험 (블록/리스트 · 담은 질문 · 도움이 된 경험)', route: '/archive', presentation: 'tab',
    placeholder3d: true,
    data: [
      { via: 'DB', detail: 'experience (cursor 20)' },
      { via: 'DB', detail: 'question saved=true' },
      { via: 'API', detail: "GET /activities/saved ('담은 질문' 위 '담은 활동' 묶음, N8)" },
      { via: 'DB', detail: "analysis_pattern (feedback in (yes,edit) and not hidden)" },
      { via: 'API', detail: '도움이 된 경험 = 도움이 됐어요를 누른 카드 (POL-36, R-08)', missing: true },
    ],
    exits: [
      { label: '경험 → 경험 상세', to: 'experience', params: { id: MOCK_ID.experience } },
      { label: '담은 질문 보기', kind: 'replace', to: 'archive', params: { section: 'questions' } },
      { label: '내 경험 보기', kind: 'replace', to: 'archive', params: { section: 'experiences' } },
      { label: '도움이 된 경험 보기', kind: 'replace', to: 'archive', params: { section: 'helpful' } },
      { label: '도움이 된 경험 → 카드 상세', to: 'card', params: { id: MOCK_ID.card } },
      { label: '리스트로 보기', kind: 'replace', to: 'archive', params: { view: 'list' } },
      { label: '담은 질문 → 질문 상세', to: 'question', params: { id: MOCK_ID.question } },
    ],
    notes: ['params: ?view=block|list ?section=experiences|questions|helpful'],
  },
  explore: {
    specId: '❓', name: '탐색', route: '/explore', presentation: 'tab',
    data: [
      { via: 'DB', detail: 'experience (내 경험 고르기)' },
      { via: 'DB', detail: 'question + question_batch' },
      { via: 'API', detail: 'GET /cards?genre=&role_filter=&cursor=' },
    ],
    exits: [
      { label: '질문 흐름 보기', kind: 'replace', to: 'explore', params: { mode: 'questions' } },
      { label: '공개 카드 보기', kind: 'replace', to: 'explore', params: { mode: 'cards' } },
      { label: '질문 → 질문 상세', to: 'question', params: { id: MOCK_ID.question } },
      { label: '카드 → 카드 상세', to: 'card', params: { id: MOCK_ID.card } },
      { label: '찾아보기 검색', to: 'search' },
    ],
    notes: ['params: ?experienceId= (고른 내 경험) ?mode=questions|cards (R-4)'],
  },
  profile: {
    specId: 'PRF-01', name: '내 프로필', route: '/profile', presentation: 'tab',
    data: [
      { via: 'DB', detail: 'profile (명세 1.7) — 공개/나만/미입력 표시 (N5)' },
      { via: 'DB', detail: 'experience visibility=profile (내 기록 전체에서, 인증 전엔 늘 없음)' },
      { via: 'DB', detail: '내 분석 미리보기 (저장된 것만, Claude 안 부름). 3개 미만이면 잠김 → 기록하기' },
      { via: 'API', detail: '질문과 답변 = GET /cards/{id} 의 qa — 프로필 공개 기록만, 펼쳤을 때' },
    ],
    exits: [
      { label: '프로필 편집', to: 'profileEdit' },
      { label: '설정', to: 'settings' },
      { label: '내 분석', to: 'analysis' },
      { label: '내 분석 잠김 → 기록하기', to: 'record' },
    ],
    notes: ['남의 프로필(/user/[id])과 컴포넌트는 같게, 훅은 따로'],
  },

  // ---------- 4.3 기록 플로우 (full) ----------
  record: {
    specId: '❓', name: '기록 시작 (이어쓰기 확인)', route: '/record', presentation: 'full',
    data: [{ via: 'local', detail: 'draft 스토어 (폰에 7일)' }],
    exits: [BACK],
    notes: [
      '쓰다 만 새 기록이 있을 때만 이 화면 ("이어서 쓸까요?"). 없으면 활동 찾기로 바로',
      '?editId= 면 확인 없이 활동 찾기로 (수정 모드)',
    ],
  },
  recordActivity: {
    specId: 'REC-01', name: '활동 찾기 (상태·활동명·공식 활동·기수)', route: '/record/activity', presentation: 'full',
    data: [{ via: 'API', detail: 'GET /activities/search (운영기관 칸 없음, PR #29)' }],
    exits: [{ label: '다음 → 분류', to: 'recordGenre', params: { editId: '$editId' } }, BACK],
    notes: ['모든 단계 ?editId= 면 수정 모드 (R-3)'],
  },
  recordGenre: {
    specId: 'REC-02', name: '분류 (분야·유형)', route: '/record/genre', presentation: 'full',
    data: [{ via: 'local', detail: '칩 상수' }],
    exits: [{ label: '다음 → 역할·기간·장소', to: 'recordRole', params: { editId: '$editId' } }, BACK],
  },
  recordRole: {
    specId: 'REC-03', name: '역할·기간·장소', route: '/record/role', presentation: 'full',
    data: [],
    exits: [{ label: '다음 → 주로 한 일', to: 'recordDid', params: { editId: '$editId' } }, BACK],
  },
  recordDid: {
    specId: 'REC-04', name: '주로 한 일 (칩 1~3 + 보강 80자)', route: '/record/did', presentation: 'full',
    data: [],
    exits: [
      { label: '저장 (여기서부터 가능)', kind: 'replace', to: 'recordSaved', params: { editId: '$editId' } },
      { label: '다음 → 조건', to: 'recordConditions', params: { editId: '$editId' } },
      BACK,
    ],
  },
  recordConditions: {
    specId: 'REC-05', name: '조건', route: '/record/conditions', presentation: 'full',
    data: [],
    exits: [
      { label: '저장', kind: 'replace', to: 'recordSaved', params: { editId: '$editId' } },
      { label: '다음 → 상황·감정', to: 'recordFeelings', params: { editId: '$editId' } },
      BACK,
    ],
  },
  recordFeelings: {
    specId: 'REC-06', name: '상황·감정', route: '/record/feelings', presentation: 'full',
    data: [],
    exits: [
      { label: '저장', kind: 'replace', to: 'recordSaved', params: { editId: '$editId' } },
      { label: '다음 → 한 줄', to: 'recordOneLiner', params: { editId: '$editId' } },
      BACK,
    ],
  },
  recordOneLiner: {
    specId: 'REC-07', name: '한 줄', route: '/record/one-liner', presentation: 'full',
    data: [],
    exits: [{ label: '저장', kind: 'replace', to: 'recordSaved', params: { editId: '$editId' } }, BACK],
  },
  recordSaved: {
    specId: '❓', name: '저장 완료', route: '/record/saved', presentation: 'overlay',
    data: [
      { via: 'DB', detail: 'experience insert 한 번' },
      { via: 'DB', detail: '진행 중이면 리마인드 제안 → notification_setting.reminders upsert · 받기 때 푸시 권한 (처음 한 번, N2)' },
    ],
    exits: [
      { label: '홈으로', kind: 'replace', to: 'home' },
      { label: '경험 보기', kind: 'replace', to: 'experience', params: { id: MOCK_ID.experience } },
      { label: '더 수정하기', kind: 'replace', to: 'recordActivity', params: { editId: MOCK_ID.experience } },
      { label: '한 줄·보강 썼으면 → 정리 확인', kind: 'replace', to: 'experienceSummarize', params: { id: MOCK_ID.experience } },
      { label: '익명 고르면 → 공개 미리보기', kind: 'replace', to: 'experiencePublish', params: { id: MOCK_ID.experience, start: 'preview' } },
      { label: '진행 중 → 리마인드 요일·시간 바꾸기', kind: 'replace', to: 'settingsReminder', params: { experienceId: MOCK_ID.experience } },
    ],
    notes: ['나가는 길은 모두 draft 를 지우고 기록 모달 전체를 닫는다 — 뒤로가기·제스처 = 홈으로 (RecordFlow finish, 12/27)'],
  },

  // ---------- 4.4 내 경험 ----------
  experience: {
    specId: 'ARC-?', name: '경험 상세', route: '/experience/[id]', presentation: 'push',
    data: [
      { via: 'DB', detail: 'experience · experience_log' },
      { via: 'API', detail: 'POST /flow-summary', missing: true },
      { via: 'API', detail: 'GET /publish/status/{id} ("다시 공개할까요?")' },
    ],
    exits: [
      { label: '수정 → 기록 (수정 모드)', to: 'recordActivity', params: { editId: '$id' } },
      { label: '추가 기록 (회차)', to: 'experienceLogNew', params: { id: '$id' } },
      { label: '이 경험의 질문', to: 'experienceQuestions', params: { id: '$id' } },
      { label: '공개 설정', to: 'experiencePublish', params: { id: '$id' } },
      { label: '내보내기', to: 'export', params: { ids: '$id' } },
      { label: '리마인드 설정', to: 'settingsReminder', params: { experienceId: '$id' } },
    ],
  },
  experienceSummarize: {
    specId: 'REC-08', name: '정리 확인 (+ 더 적어보기)', route: '/experience/[id]/summarize', presentation: 'push',
    data: [
      { via: 'API', detail: 'POST /summarize (503 이면 조용히 경험 상세로)', missing: true },
      { via: 'DB', detail: 'experience ai_tags update' },
    ],
    exits: [{ label: '완료 → 경험 상세', kind: 'replace', to: 'experience', params: { id: '$id' } }],
  },
  experienceQuestions: {
    specId: '❓', name: '이 경험의 질문', route: '/experience/[id]/questions', presentation: 'push',
    data: [
      { via: 'DB', detail: 'question · question_batch (준비 중·실패)' },
      { via: 'API', detail: 'POST /questions/regenerate · /questions/retry' },
    ],
    exits: [
      { label: '질문 → 질문 상세', to: 'question', params: { id: MOCK_ID.question } },
      { label: '더 적어보기 질문 → 답하기로 바뀜', to: 'question', params: { id: MOCK_ID.writeMoreQuestion } },
    ],
    notes: ['탐색 탭 질문 목록과 같은 컴포넌트 (R-5)'],
  },
  experiencePublish: {
    specId: 'PUB-01', name: '공개 설정 (범위 → 미리보기·가림 → 확정)', route: '/experience/[id]/publish', presentation: 'modal',
    data: [{ via: 'API', detail: 'POST /publish/preview · /confirm (409 STALE) · /settings · /unpublish' }],
    exits: [{ label: '확정 → 경험 상세', kind: 'back' }],
    notes: ['403 PROFILE_VERIFICATION_REQUIRED → 화면 안에서 안내'],
  },
  experienceLogNew: {
    specId: '❓', name: '회차 기록', route: '/experience/[id]/log/new', presentation: 'sheet',
    data: [{ via: 'DB', detail: 'experience_log insert (id 는 화면이 열릴 때 앱이 UUID 생성)' }],
    exits: [{ label: '저장 → 경험 상세', kind: 'replace', to: 'experience', params: { id: '$id' } }, BACK],
    notes: ['경험이 in_progress 가 아니면 "끝난 활동이에요"'],
  },

  // ---------- 4.5 질문 ----------
  question: {
    specId: '❓', name: '질문 상세 + 관련 경험', route: '/question/[id]', presentation: 'push',
    data: [
      { via: 'DB', detail: 'question (담기·메모·해봤어요·notify_on_related · related_new 끄기)' },
      { via: 'API', detail: 'POST /related' },
    ],
    exits: [
      { label: '관련 경험 → 카드 상세', to: 'card', params: { id: MOCK_ID.card } },
      { label: '같은 역할만', kind: 'replace', to: 'question', params: { id: '$id', filter: 'same_role' } },
      { label: '더 적어보기 답하기', to: 'questionAnswer', params: { id: '$id' } },
    ],
    notes: ['?filter=all|same_role|different_role|genre:{분야}', 'type=write_more 면 /question/[id]/answer 로 replace (redirects.ts)'],
  },
  questionAnswer: {
    specId: '❓', name: '더 적어보기 답하기', route: '/question/[id]/answer', presentation: 'sheet',
    data: [{ via: 'API', detail: 'POST /questions/{id}/answer' }],
    exits: [BACK],
  },

  // ---------- 4.6 남의 카드 ----------
  card: {
    specId: 'EXP-02', name: '카드 상세 (Q&A·도움 이유·반응)', route: '/card/[id]', presentation: 'push',
    data: [
      { via: 'API', detail: 'GET /cards/{id} (내 카드면 is_mine → "내 카드예요")' },
      { via: 'API', detail: 'POST /reactions' },
    ],
    exits: [
      { label: '질문 남기기', to: 'cardAsk', params: { id: '$id' } },
      { label: '답하기 (카드 주인) → ?answerTo=', to: 'card', params: { id: '$id', answerTo: MOCK_ID.qa } },
      { label: '도움이 됐어요 → 이유', to: 'cardHelp', params: { id: '$id' } },
      { label: '답변 👍 → 도움이 된 이유', to: 'cardAnswerHelpful', params: { id: '$id', qaId: MOCK_ID.qa } },
      { label: '작성자 프로필', to: 'user', params: { id: MOCK_ID.user } },
      { label: '내 카드의 작성자(나) → 내 프로필로 바뀜', to: 'user', params: { id: MOCK_ID.me } },
      { label: 'Q&A ⋯ 신고', to: 'report', params: { targetType: 'qa_question', targetId: MOCK_ID.qa } },
    ],
    notes: ['?qa=·?answerTo= 면 그 Q&A 로 스크롤·강조', '비슷한 경험 보기 → /search?q= (B-21)'],
  },
  cardAsk: {
    specId: 'QA-02', name: '질문 남기기 (전체 화면) · 내 질문 수정 ?edit=', route: '/card/[id]/ask', presentation: 'full',
    data: [
      { via: 'API', detail: 'POST /pii-check → 있으면 경고' },
      { via: 'API', detail: 'POST /qa · PATCH /qa/{id} (429 한도, 403 질문 받기 꺼짐·답변 뒤 수정, WRITE_RESTRICTED)' },
    ],
    exits: [{ label: '보내기', kind: 'back' }, BACK],
  },
  cardQaAnswer: {
    specId: 'QA-04a', name: '옛 답하기 주소 → /card/[id]?answerTo= 로 replace', route: '/card/[id]/qa/[qaId]/answer', presentation: 'push',
    data: [{ via: 'API', detail: '없음 — 카드 화면 안 답변 쓰기 상태 (POST·DELETE /qa/{id}/answer 는 카드 화면이)' }],
    exits: [{ label: '→ 카드 답변 쓰기', kind: 'replace', to: 'card', params: { id: MOCK_ID.card, answerTo: MOCK_ID.qa } }],
  },
  cardHelp: {
    specId: 'QA-03a', name: '카드가 도움이 된 이유', route: '/card/[id]/helpful', presentation: 'sheet',
    data: [{ via: 'API', detail: '카드 도움이 됐어요(= 담기)의 이유. 건너뛸 수 있음 (POL-36, R-08)', missing: true }],
    exits: [{ label: '남기기 · 건너뛰기', kind: 'back' }, BACK],
  },
  cardAnswerHelpful: {
    specId: 'QA-03', name: '도움이 된 이유', route: '/card/[id]/qa/[qaId]/helpful', presentation: 'sheet',
    data: [{ via: 'API', detail: 'POST /qa/{id}/helpful (라디오 5 · 기타 80자, 답변마다 1번 409 — B-19)' }],
    exits: [{ label: '남기기', kind: 'back' }, BACK],
  },
  user: {
    specId: '❓', name: '남의 프로필', route: '/user/[id]', presentation: 'push',
    data: [{ via: 'API', detail: 'GET /profiles/{id}', missing: true }],
    exits: [
      { label: '카드 → 카드 상세', to: 'card', params: { id: MOCK_ID.card } },
      { label: '신고·차단', to: 'report', params: { targetType: 'user', targetId: MOCK_ID.card } },
    ],
    notes: ['id 가 나면 /profile 로 replace (redirects.ts)', '베타는 카드 목록이 늘 빈 상태'],
  },
  report: {
    specId: 'QA-05', name: '신고·차단', route: '/report', presentation: 'sheet',
    data: [{ via: 'API', detail: 'POST /reports {qa_id, target, reason, note, block} — 신고한 글은 내 화면에서 바로 숨김' }],
    exits: [{ label: '신고 → 이전 화면 닫기', kind: 'back' }, BACK],
    notes: ['?targetType=qa_question|qa_answer|card|user|ai_question&targetId= (v0.3.24 — 뒤의 셋은 서버 미구현, real 은 준비 중)', 'real 신고는 운영 검토 대상 → 확인은 mock'],
  },
  reportDeleted: {
    specId: 'QA-05a', name: '글 삭제 안내', route: '/report/[id]', presentation: 'push',
    data: [{ via: 'API', detail: 'GET /reports/{id} (지워진 글·사유·인정된 신고 횟수, 신고자 없음)' }],
    exits: [BACK],
    notes: ['알림 content_deleted 목적지 (deeplink.ts)'],
  },

  // ---------- 4.7 분석·알림·설정·기타 ----------
  reach: {
    specId: 'VAL-01', name: '내 경험이 닿은 곳 (전체 · 카드 하나 VAL-01a)', route: '/reach', presentation: 'push',
    data: [{ via: 'API', detail: '도움이 됐어요 수 · 받은 질문 수 · 최근 이유 (POL-36, S-12)', missing: true }],
    exits: [BACK],
    notes: ['params: ?experienceId= (그 카드만, 내 카드가 아니면 볼 수 없음)'],
  },
  analysis: {
    specId: 'ANA-01', name: '분석', route: '/analysis', presentation: 'push',
    data: [{ via: 'API', detail: 'POST /analysis · /analysis/feedback (잠김이면 화면 안에서)' }],
    exits: [{ label: '근거 → 경험 상세', to: 'experience', params: { id: MOCK_ID.experience } }],
  },
  notifications: {
    specId: '❓', name: '알림함', route: '/notifications', presentation: 'push',
    data: [{ via: 'DB', detail: 'notification (cursor=created_at, read 만 update)' }],
    exits: [
      { label: '설정', to: 'settingsNotifications' },
      { label: 'new_question → 내 카드', to: 'card', params: { id: MOCK_ID.card, qa: MOCK_ID.qa } },
      { label: 'related_found → 질문', to: 'question', params: { id: MOCK_ID.question } },
      { label: 'reminder → 회차 기록', to: 'experienceLogNew', params: { id: MOCK_ID.experience } },
    ],
    notes: ['목적지는 ROUTING 5장 표와 같음 (deeplink.ts)', '문구는 서버 text.py 와 같게 앱이 만듦 (inboxText.ts)', '가짜 알림 버튼은 __DEV__ 에서만 목록 아래 (N4)'],
  },
  settings: {
    specId: '❓', name: '설정', route: '/settings', presentation: 'push',
    data: [{ via: 'local', detail: '메뉴만 · 약관·처리방침은 웹 주소가 있을 때만 (constants/links.ts)' }],
    exits: [
      { label: '알림 설정', to: 'settingsNotifications' },
      { label: '공개 기본값', to: 'settingsPublishDefault' },
      { label: '계정', to: 'settingsAccount' },
    ],
  },
  settingsAccount: {
    specId: 'SET-01', name: '계정', route: '/settings/account', presentation: 'push',
    data: [{ via: 'DB', detail: '로그아웃 시 이 기기 push_device delete (N7) · 회원 탈퇴는 repos.account.canDelete 일 때만 (B-28)' }],
    exits: [{ label: '회원 탈퇴', to: 'settingsAccountDelete' }, BACK],
  },
  settingsAccountDelete: {
    specId: 'SET-01a', name: '탈퇴 확인', route: '/settings/account/delete', presentation: 'push',
    data: [{ via: 'local', detail: 'repos.account.deleteAccount() — 지금은 요청 웹 페이지 (서버 API 대기, B-28)' }],
    exits: [{ label: '내 기록 내보내기', to: 'export' }, BACK],
  },
  settingsPublishDefault: {
    specId: 'SET-02', name: '공개 기본값', route: '/settings/publish-default', presentation: 'push',
    data: [{ via: 'local', detail: 'repos.publishDefault (이 기기에만, B-24) — 저장 완료 화면의 체크와 같은 값' }],
    exits: [BACK],
  },
  settingsNotifications: {
    specId: 'NOTI-02', name: '알림 설정', route: '/settings/notifications', presentation: 'push',
    data: [{ via: 'DB', detail: 'notification_setting upsert · push_enabled · types 분류 6개(증빙 숨김, 신고·이용 제한 포함) · 방해 금지 없음 (N3)' }],
    exits: [{ label: '활동별 리마인드', to: 'settingsReminder', params: { experienceId: MOCK_ID.experience } }],
  },
  settingsReminder: {
    specId: 'NOTI-02a', name: '활동별 리마인드', route: '/settings/reminder/[experienceId]', presentation: 'sheet',
    data: [{ via: 'DB', detail: 'notification_setting.reminders (days 0=일 … 6=토)' }],
    exits: [BACK],
  },
  activity: {
    specId: 'ACT-01', name: '활동 페이지', route: '/activity/[id]', presentation: 'push',
    data: [
      { via: 'API', detail: 'GET /activities/{id}/page (?group=reviews|qa&cursor=) · PUT·DELETE /activities/{id}/save (재현 #55)' },
    ],
    exits: [
      { label: '후기 → 카드 상세', to: 'card', params: { id: MOCK_ID.card } },
      { label: '해봤어요 → 기록', to: 'recordActivity' },
    ],
  },
  search: {
    specId: 'EXP-03a', name: '찾아보기 검색', route: '/search', presentation: 'push',
    data: [
      { via: 'API', detail: 'GET /search?q=&group=&cursor= (PR #31)' },
      { via: 'local', detail: '최근 검색어' },
    ],
    exits: [
      { label: '결과 → 카드 상세', to: 'card', params: { id: MOCK_ID.card } },
      { label: '공식 활동 → 활동 페이지', to: 'activity', params: { id: 'act-1' } },
    ],
  },
  profileEdit: {
    specId: 'PRF-02', name: '프로필 편집', route: '/profile-edit', presentation: 'modal',
    data: [{ via: 'DB', detail: 'profile update 바꾼 칸만 (셋 다 공개하면 "특정될 수 있어요", 학교 인증 전엔 공개 켜기 잠금 — N5)' }],
    exits: [{ label: '저장', kind: 'back' }, BACK],
  },
  export: {
    specId: '❓', name: '내보내기', route: '/export', presentation: 'modal',
    data: [
      { via: 'DB', detail: 'experience' },
      { via: 'local', detail: 'expo-print → 공유 시트' },
    ],
    exits: [BACK],
    notes: ['?ids= (경험 상세에서 오면 미리 선택)'],
  },
  devGallery: {
    specId: '—', name: '컴포넌트 갤러리', route: '/dev/gallery', presentation: 'push',
    data: [],
    exits: [BACK],
    notes: ['__DEV__ 아니면 not-found'],
  },
  devLab3d: {
    specId: '—', name: '3D 실험실', route: '/dev/lab3d', presentation: 'push',
    data: [],
    exits: [BACK],
    notes: ['__DEV__ 아니면 not-found', 'P5 전 3D 블록 실험 (feat/3d-lab). 실험 코드는 src/three/lab/'],
  },
};
