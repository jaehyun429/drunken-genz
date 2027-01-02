// 쿼리 키 + 쓰기 뒤 무효화 규칙 한 곳 (ROADMAP P2). 훅은 키를 직접 만들지 않고 여기서 가져온다
import type { QueryClient } from '@tanstack/react-query';

import type { CardListParams, RelatedParams, SearchParams } from './repositories';

export const queryKeys = {
  // 내 경험 (Supabase 직접). userId 를 키에 넣는다 — 로그아웃·다른 계정 로그인 때 남의 캐시를 안 보게
  archive: {
    all: ['archive'] as const,
    list: (userId: string) => ['archive', 'list', userId] as const,
    detail: (userId: string, experienceId: string) => ['archive', 'detail', userId, experienceId] as const,
    // 가볍게 전부 (3D 탑·알림 설정). archive 아래라 저장·수정·삭제·고정 뒤 같이 새로 고침
    brief: (userId: string) => ['archive', 'brief', userId] as const,
  },
  // 한 경험의 질문 + 최근 batch (Supabase 직접, P2-T6)
  myQuestions: {
    all: ['myQuestions'] as const,
    forExperience: (userId: string, experienceId: string) => ['myQuestions', userId, experienceId] as const,
    one: (userId: string, id: string) => ['myQuestions', userId, 'one', id] as const,
    savedCount: (userId: string) => ['myQuestions', userId, 'savedCount'] as const,
    listAll: (userId: string) => ['myQuestions', userId, 'listAll'] as const,
  },
  // 회차 기록 (Supabase 직접, REC-09)
  logs: {
    all: ['logs'] as const,
    forExperience: (userId: string, experienceId: string) => ['logs', userId, experienceId] as const,
  },
  // 담은 활동 (서버 GET /activities/saved, N8)
  activitiesSaved: ['activities', 'saved'] as const,
  // 글 삭제 안내 (QA-05a)
  deletedReport: (reportId: string) => ['reports', 'deleted', reportId] as const,
  // 알림함 (Supabase 직접, N4)
  inbox: {
    all: ['inbox'] as const,
    list: (userId: string) => ['inbox', 'list', userId] as const,
    unread: (userId: string) => ['inbox', 'unread', userId] as const,
  },
  // 알림 설정 (Supabase 직접, N2·N3)
  notificationSettings: (userId: string) => ['notificationSettings', userId] as const,
  cards: {
    all: ['cards'] as const,
    list: (params: CardListParams = {}) => ['cards', 'list', params] as const,
    detail: (experienceId: string) => ['cards', 'detail', experienceId] as const,
    search: (params: SearchParams) => ['cards', 'search', params] as const,
  },
  // 카드 도움이 됐어요 = 담기 (POL-36). 내 것이라 userId 를 키에
  cardHelp: {
    all: ['cardHelp'] as const,
    list: (userId: string) => ['cardHelp', userId, 'list'] as const,
    reason: (userId: string, experienceId: string) => ['cardHelp', userId, 'reason', experienceId] as const,
    reach: (userId: string, experienceId: string | null) => ['cardHelp', userId, 'reach', experienceId] as const,
  },
  related: {
    all: ['related'] as const,
    list: (params: Omit<RelatedParams, 'cursor'>) => ['related', params] as const,
  },
  analysis: ['analysis'] as const,
  // 홈 분석 카드 (DB 만). 분석 응답·기록 저장 뒤 다시 읽음 — 싼 읽기라 invalidate
  // 저장된 공개용 분석 문장 (내보내기, DB 직접)
  analysisPublicSentence: (userId: string) => ['analysis', 'publicSentence', userId] as const,
  // 앞부분이 publicSentence 와 같아서 분석에서 응답하면 둘 다 새로 읽힘
  analysisConfirmedSentence: (userId: string) => ['analysis', 'publicSentence', userId, 'confirmed'] as const,
  analysisPreview: (userId: string) => ['analysis', 'preview', userId] as const,
  publish: {
    all: ['publish'] as const,
    preview: (experienceId: string, visibility: string) => ['publish', 'preview', experienceId, visibility] as const,
    status: (experienceId: string) => ['publish', 'status', experienceId] as const,
    // 앞으로 쓰는 기록의 기본 공개 범위 (결정표 8-2)
    default: (userId: string) => ['publish', 'default', userId] as const,
  },
  activities: (q: string) => ['activities', q] as const,
  // 활동 페이지 (ACT-01). group 별 더 불러오기는 따로
  activityPage: (activityId: string, group: 'top' | 'reviews' | 'qa' = 'top') => ['activity-page', activityId, group] as const,
  // 홈 이번 주 (Supabase 직접, N6). 주가 바뀌면 키도 바뀜
  homeWeek: (userId: string, sinceDate: string) => ['archive', 'homeWeek', userId, sinceDate] as const,
  // 내 프로필 (Supabase 직접, N5)
  myProfile: (userId: string) => ['myProfile', userId] as const,
  profiles: {
    all: ['profiles'] as const,
    detail: (userId: string) => ['profiles', userId] as const,
  },
  recordAi: {
    summarize: (experienceId: string) => ['recordAi', 'summarize', experienceId] as const,
    flowSummary: (experienceId: string) => ['recordAi', 'flowSummary', experienceId] as const,
  },
};

// 쓰기가 성공한 뒤 다시 받아야 하는 것. 훅의 onSuccess 가 이것만 부른다
export const invalidate = {
  // 반응·담기·취소·이유 → 그 카드 상세(my_reaction) + 담은 목록·이유 (관련성이 부족해요로 바꾸면 담기가 지워짐)
  afterReaction: (qc: QueryClient, experienceId: string) =>
    Promise.all([qc.invalidateQueries({ queryKey: queryKeys.cards.detail(experienceId) }), qc.invalidateQueries({ queryKey: queryKeys.cardHelp.all })]),
  // Q&A 남기기·답하기·도움 이유 → 그 카드 상세 + 목록(qa_count)
  // 분석 피드백 → 분석
  // 공개 확정·내리기·설정 → 그 기록의 공개 상태 + 카드 전부(내 카드가 목록·상세에 보이거나 사라짐)
  // + 보관소(내 경험의 visibility·published_at 이 바뀜, P2-T4)
  afterPublish: (qc: QueryClient, experienceId: string) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.publish.status(experienceId) }),
      qc.invalidateQueries({ queryKey: queryKeys.cards.all }),
      qc.invalidateQueries({ queryKey: queryKeys.archive.all }),
    ]),
  // 기록 저장·수정 → 보관소 목록·그 경험 (P2-T5a) + 질문 (저장하면 서버가 새 batch 를 만듦, P2-T6)
  afterExperienceWrite: (qc: QueryClient) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.archive.all }),
      qc.invalidateQueries({ queryKey: queryKeys.myQuestions.all }),
      qc.invalidateQueries({ queryKey: ['analysis', 'preview'] }), // 기록 수가 바뀜 (POST /analysis 는 안 부름)
    ]),
  // 다시 만들기·다시 시도·더 적어보기 답 → 질문 목록 (P2-T6)
  afterQuestionBatch: (qc: QueryClient) => qc.invalidateQueries({ queryKey: queryKeys.myQuestions.all }),
  // 신고+차단 → 그 사람이 나오는 곳 전부
  afterBlock: (qc: QueryClient) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.cards.all }),
      qc.invalidateQueries({ queryKey: queryKeys.related.all }),
      qc.invalidateQueries({ queryKey: queryKeys.cardHelp.all }),
      qc.invalidateQueries({ queryKey: queryKeys.profiles.all }),
    ]),
};
