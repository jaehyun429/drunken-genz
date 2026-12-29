// 카드 Q&A 훅 (소윤 서버, 12/29 Q1 real). 쓰고 나면 카드 상세 캐시의 그 질문만 갈아끼움 (목록 전체를 다시 받지 않음)
// 전부 Claude 안 부름. 질문 남기기·나도 궁금해요·도움이 됐어요·신고는 남이 보는 쓰기 → real 확인은 하영이 누름
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { invalidate, queryKeys } from '@/api/queryKeys';
import type { CardDetail, CardQa, HelpfulInput, ReportInput } from '@/models';

// 카드 상세 캐시의 qa[] 를 고친다. 캐시가 없으면 그냥 둠 (다음에 열 때 서버에서 받음)
export function patchCardQa(qc: QueryClient, experienceId: string, fn: (qa: CardQa[]) => CardQa[]) {
  qc.setQueryData<CardDetail>(queryKeys.cards.detail(experienceId), (d) => {
    if (!d) return d;
    const qa = fn(d.qa);
    return { ...d, qa, card: { ...d.card, qaCount: qa.length } };
  });
}
const replaceOne = (item: CardQa) => (qa: CardQa[]) => qa.map((q) => (q.id === item.id ? item : q));

// QA-02 질문 남기기 → 목록 맨 뒤에 (서버 정렬은 다음에 받을 때). 탐색 목록의 질문 수도 바뀜
export function useAskQa(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (question: string) => repos.qa.ask({ experienceId, question }),
    onSuccess: (item) => {
      patchCardQa(qc, experienceId, (qa) => [...qa, item]);
      void qc.invalidateQueries({ queryKey: ['cards', 'list'] });
    },
  });
}

// QA-01-⑥ 내 질문 수정·삭제 (답변 전만 — 서버도 403)
export function useEditQa(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { qaId: string; question: string }) => repos.qa.edit(input.qaId, input.question),
    onSuccess: (item) => patchCardQa(qc, experienceId, replaceOne(item)),
  });
}

export function useDeleteQa(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (qaId: string) => repos.qa.remove(qaId),
    onSuccess: (_, qaId) => {
      patchCardQa(qc, experienceId, (qa) => qa.filter((q) => q.id !== qaId));
      void qc.invalidateQueries({ queryKey: ['cards', 'list'] });
    },
  });
}

// QA-04a·b·c 답변 달기·수정·삭제 (카드 주인)
export function useAnswerQa(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { qaId: string; answer: string }) => repos.qa.answer(input.qaId, input.answer),
    onSuccess: (item) => patchCardQa(qc, experienceId, replaceOne(item)),
  });
}

export function useDeleteAnswer(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (qaId: string) => repos.qa.deleteAnswer(qaId),
    onSuccess: (item) => patchCardQa(qc, experienceId, replaceOne(item)),
  });
}

// QA-01-⑤ 나도 궁금해요 — 누르자마자 바꾸고 실패하면 되돌림
export function useCurious(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { qaId: string; on: boolean }) => repos.qa.curious(input.qaId, input.on),
    onMutate: ({ qaId, on }) => {
      const before = qc.getQueryData<CardDetail>(queryKeys.cards.detail(experienceId));
      patchCardQa(qc, experienceId, (qa) => qa.map((q) => (q.id === qaId && q.iCurious !== on ? { ...q, iCurious: on, curiousCount: q.curiousCount + (on ? 1 : -1) } : q)));
      return { before };
    },
    onError: (_e, _v, ctx) => ctx?.before && qc.setQueryData(queryKeys.cards.detail(experienceId), ctx.before),
    onSuccess: (s) => patchCardQa(qc, experienceId, (qa) => qa.map((q) => (q.id === s.qaId ? { ...q, iCurious: s.iCurious, curiousCount: s.curiousCount } : q))),
  });
}

// QA-03 도움이 된 이유 → 그 답변의 👍 +1. 이미 남겼으면(409) 남긴 것으로 표시
export function useHelpful(experienceId: string, qaId: string) {
  const qc = useQueryClient();
  const mark = () => patchCardQa(qc, experienceId, (qa) => qa.map((q) => (q.id === qaId && !q.iHelpful ? { ...q, iHelpful: true, helpfulCount: q.helpfulCount + 1 } : q)));
  return useMutation({
    mutationFn: (input: HelpfulInput) => repos.qa.helpful(qaId, input),
    onSuccess: mark,
  });
}

// QA-05 신고(+차단). 신고한 글은 내 화면에서 바로 숨김 — 질문은 빼고, 답변은 '신고한 답변이에요'. 차단이면 보이는 곳 전부 다시
export function useReport(experienceId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ReportInput) => repos.reports.report(input),
    onSuccess: (r, input) => {
      if (experienceId) {
        patchCardQa(qc, experienceId, (qa) =>
          input.targetType === 'qa_question' ? qa.filter((q) => q.id !== input.targetId) : qa.map((q) => (q.id === input.targetId ? { ...q, answer: null, answerHidden: true } : q)),
        );
      }
      if (r.blocked) void invalidate.afterBlock(qc);
    },
  });
}

// QA-05a 글 삭제 안내
export function useDeletedReport(reportId: string | undefined) {
  return useQuery({ queryKey: queryKeys.deletedReport(reportId ?? ''), queryFn: () => repos.reports.deleted(reportId!), enabled: !!reportId });
}
