// /question/[id]/answer 더 적어보기 답 로직 (REC-08-②·홈, N8) — 모양과 분리
// 서버 POST /questions/{id}/answer (내 write_more 질문만, 1~80자, Claude 안 부름). 답은 question.answer 에 (B-16 — 보강 원문 아님)
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText, isAppError } from '@/api';
import { QUESTION_ANSWER_MAX } from '@/constants/limits';

import { useAnswerWriteMore, useMyQuestion } from './hooks';

export function useQuestionAnswer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useMyQuestion(id);
  const answer = useAnswerWriteMore(id ?? '');
  const [edited, setEdited] = useState<string | null>(null);
  const question = q.data;
  const text = edited ?? question?.answer ?? '';
  const trimmed = text.trim();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/' as Href));

  return {
    loading: q.isPending,
    loadError: q.error ? (isAppError(q.error) && q.error.code === 'NOT_FOUND' ? '지금은 볼 수 없는 질문이에요' : errorText(q.error)) : null,
    // 더 적어보기 질문이 아니면 답 칸 없음 (해볼 것·상상해보기는 /question/[id])
    notWriteMore: !!question && question.type !== 'write_more',
    questionId: question?.id ?? null,
    questionText: question?.text ?? '',
    from: question?.sourceActivityName ?? '',
    answered: !!question?.answer,
    text,
    setText: setEdited,
    max: QUESTION_ANSWER_MAX,
    canSave: !!trimmed && [...trimmed].length <= QUESTION_ANSWER_MAX && trimmed !== (question?.answer ?? '') && !answer.isPending,
    saving: answer.isPending,
    saveError: answer.error ? errorText(answer.error) : null,
    save: () => answer.mutate(trimmed, { onSuccess: close }),
    close,
  };
}
