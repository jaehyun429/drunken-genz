// 카드 Q&A 훅 (질문 남기기·답하기·도움이 된 이유)과 신고. 서버 미구현 → mock (소윤)
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { invalidate } from '@/api/queryKeys';
import type { HelpfulInput, ReportInput } from '@/models';

// experienceId 는 이 Q&A 가 달린 카드 (쓰고 나면 그 카드 상세를 다시 받음)
export function useAskQa(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { type: string; question: string }) => repos.qa.ask({ experienceId, ...input }),
    onSuccess: () => invalidate.afterQa(qc, experienceId),
  });
}

export function useAnswerQa(experienceId: string, qaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (answer: string) => repos.qa.answer(qaId, answer),
    onSuccess: () => invalidate.afterQa(qc, experienceId),
  });
}

export function useHelpful(experienceId: string, qaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: HelpfulInput) => repos.qa.helpful(qaId, input),
    onSuccess: () => invalidate.afterQa(qc, experienceId),
  });
}

export function useReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ReportInput) => repos.reports.report(input),
    onSuccess: (_, input) => (input.block ? invalidate.afterBlock(qc) : undefined),
  });
}
