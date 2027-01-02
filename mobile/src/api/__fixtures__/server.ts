// 서버 응답 예시 (서버 모양 그대로). 명세 2부 예시 기반, id 는 screens.ts MOCK_ID 와 같게
// satisfies 로 app-types·manual-types 와 맞는지 컴파일 때 검사한다 → 서버 타입이 바뀌면 여기서 먼저 깨진다
// 쓰는 곳: mappers.test.ts, P2-T11 mock 저장소
import type { components } from '@server-api';

import type {
  FlowSummaryRaw,
  PublicProfileRaw,
  SummarizeRaw,
} from '../manual-types';

type S = components['schemas'];

// #44 (12/27) 카드 Q&A 에 생긴 칸 — 익명 닉네임·나도 궁금해요·👍·답변 수정됨·작성일. 질문 유형(type)은 빠짐
const qaExtra = {
  answer_hidden: false,
  created_at: '2026-12-01T09:00:00Z',
  answer_edited: false,
  asker_nickname: '부지런한 펭귄',
  curious_count: 0,
  i_curious: false,
  i_helpful: false,
  helpful_count: 0,
};

// ── 카드 ──
// 흐리기 없는 보통 카드 (공식 활동 + 기수)
export const cardPlain = {
  experience_id: 'card-1',
  activity_name: '대학 축제 운영',
  genre: '행사 운영',
  role: '부스 운영 담당',
  did_chips: ['부스 운영', '일정 관리'],
  one_liner: '사람이 몰릴 때 동선을 바꿨더니 줄이 줄었다',
  official_activity: { name: '대학 축제 운영', verified: true, org: '수원대학교', period: 13 },
  published_at: '2026-12-01T09:00:00Z',
  accept_questions: true,
  qa_count: 2,
  is_mine: false,
  period_start: '2026-03',
  period_end: '2026-06',
  period_hidden: false,
  blurred: false,
} satisfies S['PublicCard'];

// 흐린 카드: 기간 숨김, 학교명·기수 null, 질문 받기 꺼짐
export const cardBlurred = {
  experience_id: 'card-2',
  activity_name: '예비창업패키지',
  genre: '경영·마케팅',
  role: '팀원',
  did_chips: ['시장 조사'],
  one_liner: null,
  official_activity: { name: '예비창업패키지', verified: true, org: null, period: null },
  published_at: '2026-11-20T09:00:00Z',
  accept_questions: false,
  qa_count: 0,
  is_mine: false,
  period_start: null,
  period_end: null,
  period_hidden: true,
  blurred: true,
} satisfies S['PublicCard'];

// 공식 활동 없이 자유 입력, 내 카드
export const cardMine = {
  experience_id: 'exp-1',
  activity_name: '동아리 홍보',
  genre: '디자인·콘텐츠',
  role: '디자이너',
  did_chips: ['포스터 제작'],
  one_liner: '처음으로 마감 일정을 내가 정했다',
  official_activity: null,
  published_at: '2026-12-10T09:00:00Z',
  accept_questions: true,
  qa_count: 1,
  is_mine: true,
  period_start: '2026-09',
  period_end: null,
  period_hidden: false,
  blurred: false,
} satisfies S['PublicCard'];

export const cardList = {
  items: [cardPlain, cardBlurred],
  next_cursor: 'cursor-2',
} satisfies S['CardList'];

export const cardDetail = {
  card: cardPlain,
  detail: {
    situation_chips: ['갑자기 사람이 몰림'],
    situation_notes: { '갑자기 사람이 몰림': '점심시간에 줄이 50m' },
    emotion_chips: ['뿌듯함'],
    conditions: { scale: '6~15명' },
    did_notes: { '부스 운영': '동선을 두 줄로 나눔' },
    flow_summary: null,
    status: 'done',
    type: '학생회·행사',
    period_start: '2026-03',
    period_end: '2026-06',
    place: '교내 행사장',
  },
  qa: [
    {
      id: 'qa-1',
      ...qaExtra,
      question: '동선은 누가 정했나요?',
      answer: '팀장이랑 같이 정했어요',
      status: 'answered',
      answered_at: '2026-12-02T09:00:00Z',
      is_mine: false,
      helpful_reasons: [{ chip: '기준이 생겼어요', text: null }],
    },
    {
      id: 'qa-2',
      ...qaExtra,
      question: '다시 한다면 뭘 바꾸고 싶나요?',
      answer: null,
      status: 'waiting',
      answered_at: null,
      is_mine: true,
      helpful_reasons: [],
    },
  ],
  my_reaction: '나도 그랬어',
  my_reaction_note: null,
} satisfies S['CardDetail'];

// 목록 2쪽 (cursor-2 로 부르면). next_cursor null = 끝
export const cardPage2 = {
  items: [{ ...cardPlain, experience_id: 'card-3', activity_name: '교내 축제 스태프', role: '안내 담당', qa_count: 0 }],
  next_cursor: null,
} satisfies S['CardList'];

// 질문 받기 꺼진 흐린 카드의 상세 (Q&A 없음)
export const cardDetailBlurred = {
  ...cardDetail,
  card: cardBlurred,
  detail: { ...cardDetail.detail, period_start: null, period_end: null, place: null },
  qa: [],
  my_reaction: null,
  my_reaction_note: null,
} satisfies S['CardDetail'];

// 내 카드의 상세: 내가 답할 질문 하나 (qa-3, 카드 주인 답하기 확인용)
export const cardDetailMine = {
  ...cardDetail,
  card: cardMine,
  qa: [
    {
      id: 'qa-3',
      ...qaExtra,
      question: '마감 일정을 왜 직접 정하셨어요?',
      answer: null,
      status: 'waiting',
      answered_at: null,
      is_mine: false,
      helpful_reasons: [],
    },
  ],
  my_reaction: null,
  my_reaction_note: null,
} satisfies S['CardDetail'];

export const relatedOut = {
  items: [
    { card: cardPlain, reason: '같은 행사 운영에서 동선을 바꾼 경험' },
    { card: cardBlurred, reason: null },
  ],
  next_cursor: null,
} satisfies S['RelatedOut'];

export const reactionOut = { experience_id: 'card-1', chip: '나도 그랬어', note: null } satisfies S['ReactionOut'];

// ── 질문·분석 ──
export const savedQuestion = {
  id: 'q-1',
  experience_id: 'exp-1',
  source_activity_name: '동아리 홍보',
  type: 'try_next',
  axis: 'role',
  text: '내가 팀장이었다면 마감을 어떻게 정했을까?',
  source: '한 줄',
  memo: null,
  is_done: false,
  done_dismissed: false,
  linked_experience_id: null,
  related_new: false,
  created_at: '2026-12-10T09:05:00Z',
} satisfies S['SavedQuestion'];

export const analysisOut = {
  locked: false,
  record_count: 4,
  patterns: [
    {
      id: 'pattern-1',
      text: '일정이 밀리면 먼저 범위를 줄이는 편이에요',
      evidence: [
        { experience_id: 'exp-1', activity_name: '동아리 홍보', log_id: null, log_date: null },
        { experience_id: 'exp-2', activity_name: '학과 축제 스태프', log_id: 'log-1', log_date: '2026-12-10' },
      ],
      feedback: null,
      edited_text: null,
      reask: null,
      reask_new_count: null,
    },
    {
      id: 'pattern-2',
      text: '처음 보는 사람에게 먼저 말을 거는 역할을 맡아요',
      evidence: [
        { experience_id: 'exp-2', activity_name: '학과 축제 스태프', log_id: null, log_date: null },
        { experience_id: 'exp-3', activity_name: '카페 아르바이트', log_id: null, log_date: null },
      ],
      feedback: null,
      edited_text: null,
      reask: 'repeated',
      reask_new_count: 2,
    },
  ],
  criteria: {
    private: '직접 사람을 만나 반응을 보는 자리를 먼저 고르는 편이에요.',
    public: '사람들의 반응을 바로 볼 수 있는지를 보고 활동을 골라요.',
    retry_left: 3,
    feedback: null,
    edited_private: null,
    edited_public: null,
    reask: false,
  },
  saved_questions: [savedQuestion],
  last_updated: '2026-12-20T09:00:00Z',
  has_new_records: false,
  reask_count: 1,
} satisfies S['AnalysisOut'];

// '아니에요 → 새 문장' 뒤 (mock)
export const criteriaRetried = { private: '마감이 분명한 일을 맡을 때 더 오래 버티는 편이에요.', public: '마감과 맡은 몫이 분명한지를 보고 활동을 골라요.' };

export const analysisLocked = {
  ...analysisOut,
  locked: true,
  record_count: 2,
  patterns: [],
  saved_questions: [],
  last_updated: null,
  criteria: { private: null, public: null, retry_left: 0, feedback: null, edited_private: null, edited_public: null, reask: false },
  reask_count: 0,
} satisfies S['AnalysisOut'];

export const answerOut = { id: 'wm-1', answered_at: '2026-12-21T09:00:00Z' } satisfies S['AnswerOut'];

export const batchStarted = { batch_id: 'batch-1', status: 'pending', generation: 2, note: null } satisfies S['BatchStarted'];

// ── 공식 활동·공개·연락처 (소윤, 손으로 쓴 타입) ──
export const activitySearch = {
  items: [
    { id: 'act-1', name: '대학 축제 운영', organizer: '총학생회', record_count: 12, genre: '행사 운영', type: '학생회·행사', has_orgs: false },
    { id: 'act-2', name: '예비창업패키지', organizer: '창업진흥원', record_count: null, genre: '경영·마케팅', type: '대외활동', has_orgs: false },
    // 프로토타입 REC-01a 예시 (과준 → 과제전)
    { id: 'act-3', name: '2026-1 정보문화학과 과제전', organizer: '정보문화학과', record_count: 7, genre: '행사 운영', type: '학생회·행사', has_orgs: false },
    { id: 'act-4', name: '2025-2 정보문화학과 과제전', organizer: '정보문화학과', record_count: 5, genre: '행사 운영', type: '학생회·행사', has_orgs: false },
    { id: 'act-5', name: '과제전 준비위원회', organizer: '타 학과', record_count: null, genre: '행사 운영', type: null, has_orgs: false },
  ],
} satisfies S['ActivitySearch'];

export const publishPreview = {
  preview: { ...cardMine, published_at: null, qa_count: 0 },
  mask_suggestions: [
    { field: 'official_period', original: '13기', suggested: null, reason: '기수' },
    { field: 'place', original: '수원대학교 학생회관', suggested: '경기 소재 대학', reason: '학교 이름' },
  ],
  pii_warnings: [
    { field: 'one_liner', pattern: 'email' },
    { field: 'did_notes', chip: '포스터 제작', pattern: 'phone' },
  ],
  preview_hash: 'hash-1',
} satisfies S['PublishPreview'];

export const publishConfirm = {
  experience_id: 'exp-1',
  visibility: 'anonymous',
  published_at: '2026-12-22T09:00:00Z',
  accept_questions: true,
  masked: ['official_period'],
} satisfies S['PublishConfirm'];

export const unpublish = { experience_id: 'exp-1', visibility: 'private' } satisfies S['Unpublish'];

export const publishSettings = { experience_id: 'exp-1', accept_questions: false } satisfies S['PublishSettings'];

export const publishStatus = {
  experience_id: 'exp-1',
  visibility: 'anonymous',
  published_at: '2026-12-22T09:00:00Z',
  accept_questions: true,
  changed_since_publish: true,
} satisfies S['PublishStatus'];

export const piiCheck = {
  found: [{ type: 'phone', span: [6, 19] }],
  cleaned: '연락 주세요',
} satisfies S['PiiCheck'];

// ── 찾아보기 검색 (재현 #31, 손으로 쓴 타입). group=all: 묶음마다 3개까지, next_cursor 는 늘 null ──
export const searchAll = {
  activities: {
    items: [
      {
        id: 'act-2',
        name: '예비창업패키지',
        organizer: '창업진흥원',
        genre: '경영·마케팅',
        type: null,
        experience_count: null,
        matches: [{ field: 'name', key: null, text: '예비창업패키지', start: 0, end: 4 }],
      },
    ],
    total: 1,
    next_cursor: null,
  },
  content: {
    items: [{ card: cardBlurred, matches: [{ field: 'activity_name', key: null, text: '예비창업패키지', start: 0, end: 4 }] }],
    total: 5,
    next_cursor: null,
  },
  qa: {
    items: [
      {
        id: 'qa-1',
        experience_id: 'card-1',
        activity_name: '대학 축제 운영',
        question: '예비 창업자랑 같이 했나요?',
        answer: null,
        status: 'waiting',
        is_mine: false,
        matches: [{ field: 'question', key: null, text: '예비 창업자랑 같이 했나요?', start: 0, end: 5 }],
        answer_hidden: false,
      },
    ],
    total: 1,
    next_cursor: null,
  },
  suggestions: [],
} satisfies S['SearchOut'];

// ── 서버 미구현 7개 (소윤, 손으로 쓴 타입) ──
// 학교는 공개, 전공은 비공개(키 없음), 학년은 미입력(null)
export const publicProfile = {
  nickname: '두디',
  school: '서울 소재 대학',
  grade: null,
  cards: [cardPlain],
  qa_visible: false,
} satisfies PublicProfileRaw;

export const summarize = {
  suggested_chips: { did: ['포스터 제작', '일정 관리'], situation: ['마감이 촉박함'], emotion: ['뿌듯함'] },
  already_selected: ['포스터 제작'],
  follow_up: ['마감을 정할 때 누구와 상의했나요?'],
} satisfies SummarizeRaw;

export const flowSummary = {
  summary: '처음엔 포스터만 맡았다가 3주차부터 일정까지 챙기게 됐어요',
  log_count: 4,
} satisfies FlowSummaryRaw;

// 활동 페이지 (ACT-01, 재현 #55)
export const activityPage = {
  activity: { id: 'act-1', name: '대학 축제 운영', organizer: '총학생회', genre: '행사 운영', type: '학생회·행사', experience_count: 12 },
  few: false,
  saved: false,
  notify: false,
  reviews: { items: [cardBlurred], total: 12, next_cursor: 'r2' },
  qa: {
    items: [
      {
        id: 'qa-1', experience_id: 'card-1', question: '스태프는 몇 명이었나요?', answer: '열 명쯤이요', answer_hidden: false, status: 'answered',
        created_at: '2026-12-20T09:00:00Z', answered_at: '2026-12-21T09:00:00Z', answer_edited: false, asker_nickname: '익명의 두더지',
        is_mine: false, curious_count: 4, i_curious: false, i_helpful: false, helpful_count: 1, helpful_reasons: [],
      },
    ],
    total: 1,
    next_cursor: null,
  },
  similar: [],
} satisfies S['ActivityPageOut'];

export const activityPageFew = {
  ...activityPage,
  activity: { ...activityPage.activity, id: 'act-2', name: '예비창업패키지', genre: '경영·마케팅', experience_count: null },
  few: true,
  reviews: null,
  qa: null,
  similar: [{ id: 'act-1', name: '대학 축제 운영', organizer: '총학생회', genre: '행사 운영', type: '학생회·행사', experience_count: 12 }],
} satisfies S['ActivityPageOut'];

// 글 삭제 안내 (QA-05a, GET /reports/{id})
export const deletedReport = {
  report_id: 'report-deleted-1',
  target: 'question',
  content: '단톡방 링크 드릴게요 들어오세요',
  reason: '홍보·광고',
  strikes: 1,
  restricted_until: null,
} satisfies S['DeletedReport'];
