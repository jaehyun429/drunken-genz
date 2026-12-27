// 쿼리 키 + 쓰기 뒤 무효화 규칙 한 곳 (ROADMAP P2). 훅은 키를 직접 만들지 않고 여기서 가져온다
import type { QueryClient } from '@tanstack/react-query';

import type { CardListParams, RelatedParams, SearchParams } from './repositories';

export const queryKeys = {
  // 내 경험 (Supabase 직접). userId 를 키에 넣는다 — 로그아웃·다른 계정 로그인 때 남의 캐시를 안 보게
  archive: {
    all: ['archive'] as const,
    list: (userId: string) => ['archive', 'list', userId] as const,
    detail: (userId: string, experienceId: string) => ['archive', 'detail', userId, experienceId] as const,
  },
  cards: {
    all: ['cards'] as const,
    list: (params: CardListParams = {}) => ['cards', 'list', params] as const,
    detail: (experienceId: string) => ['cards', 'detail', experienceId] as const,
    search: (params: SearchParams) => ['cards', 'search', params] as const,
  },
  related: {
    all: ['related'] as const,
    list: (params: Omit<RelatedParams, 'cursor'>) => ['related', params] as const,
  },
  analysis: ['analysis'] as const,
  publish: {
    all: ['publish'] as const,
    preview: (experienceId: string, visibility: string) => ['publish', 'preview', experienceId, visibility] as const,
    status: (experienceId: string) => ['publish', 'status', experienceId] as const,
  },
  activities: (q: string) => ['activities', q] as const,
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
  // 반응 → 그 카드 상세(my_reaction)
  afterReaction: (qc: QueryClient, experienceId: string) =>
    qc.invalidateQueries({ queryKey: queryKeys.cards.detail(experienceId) }),
  // Q&A 남기기·답하기·도움 이유 → 그 카드 상세 + 목록(qa_count)
  afterQa: (qc: QueryClient, experienceId: string) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.cards.detail(experienceId) }),
      qc.invalidateQueries({ queryKey: ['cards', 'list'] }),
    ]),
  // 분석 피드백 → 분석
  afterPatternFeedback: (qc: QueryClient) => qc.invalidateQueries({ queryKey: queryKeys.analysis }),
  // 공개 확정·내리기·설정 → 그 기록의 공개 상태 + 카드 전부(내 카드가 목록·상세에 보이거나 사라짐)
  // + 보관소(내 경험의 visibility·published_at 이 바뀜, P2-T4)
  afterPublish: (qc: QueryClient, experienceId: string) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.publish.status(experienceId) }),
      qc.invalidateQueries({ queryKey: queryKeys.cards.all }),
      qc.invalidateQueries({ queryKey: queryKeys.archive.all }),
    ]),
  // 기록 저장·수정 → 보관소 목록·그 경험 (P2-T5a). TODO(P2-T6): 저장 뒤 질문 batch 목록도
  afterExperienceWrite: (qc: QueryClient) => qc.invalidateQueries({ queryKey: queryKeys.archive.all }),
  // 신고+차단 → 그 사람이 나오는 곳 전부
  afterBlock: (qc: QueryClient) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.cards.all }),
      qc.invalidateQueries({ queryKey: queryKeys.related.all }),
      qc.invalidateQueries({ queryKey: queryKeys.profiles.all }),
    ]),
  // 더 적어보기 답·다시 만들기 → TODO(P2-T6): Supabase question·question_batch 목록 (지금은 다시 받을 서버 쿼리 없음)
};
