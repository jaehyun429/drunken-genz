// 내 카드 답변 쓰기 상태 로직 (QA-04a·04b, ROUTING v0.3.20 /card/[id]?answerTo=<qaId>) — 모양과 분리. view 는 screens/AnswerComposer
// 아래 입력창 + 목록에서 그 질문 강조(CardDetailScreen). 이미 답이 있으면 수정 (원래 답을 채워서, '수정됨', 다시 알리지 않음 — 서버)
import { router } from 'expo-router';
import { useState } from 'react';

import { errorText, isAppError } from '@/api';
import { QA_ANSWER_MAX, QA_ANSWER_MIN } from '@/constants/limits';
import { usePiiCheck } from '@/features/record/hooks';
import type { Card, CardQa } from '@/models';
import { confirm } from '@/navigation/confirm';

import { lengthProblem, qaWriteErrorText } from './format';
import { useAnswerQa } from './hooks';

export function useAnswerComposer(card: Card, list: CardQa[], answerTo: string | null) {
  const answer = useAnswerQa(card.id);
  const pii = usePiiCheck();
  // 질문이 바뀌면 입력을 새로 (질문 id 별로 쓴 글을 따로 들고 있음)
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [piiWarning, setPiiWarning] = useState<string | null>(null);
  // 남의 카드면 무시 (ROUTING EXP-02)
  const target = card.isMine && answerTo ? (list.find((q) => q.id === answerTo) ?? null) : null;
  const original = target?.answer ?? '';
  const text = target ? (drafts[target.id] ?? original) : '';
  const problem = lengthProblem(text, QA_ANSWER_MIN, QA_ANSWER_MAX);
  const busy = answer.isPending || pii.isPending;

  const leave = () => {
    setPiiWarning(null);
    answer.reset();
    router.setParams({ answerTo: undefined });
  };

  async function submit() {
    if (!target || problem || busy) return;
    setPiiWarning(null);
    const found = await pii.mutateAsync(text).catch(() => null);
    if (found?.found.length) {
      const ok = await confirm({ title: '연락처·SNS ID 가 들어 있어요', message: '답변은 모두에게 공개돼요. 지우고 다시 볼까요?', ok: '지우기', cancel: '그대로 두기' });
      if (ok) setDrafts((d) => ({ ...d, [target.id]: found.cleaned }));
      setPiiWarning('연락처·SNS ID 는 보낼 수 없어요');
      return;
    }
    answer.mutate(
      { qaId: target.id, answer: text.trim() },
      {
        onSuccess: () => {
          setDrafts((d) => {
            const next = { ...d };
            delete next[target.id];
            return next;
          });
          leave();
        },
      },
    );
  }

  return {
    open: !!target,
    // 질문이 안 보임(지워짐·신고) → 쓸 수 없음
    missing: card.isMine && !!answerTo && !target,
    editing: !!target?.answer,
    question: target?.question ?? '',
    text,
    setText: (t: string) => {
      if (!target) return;
      setDrafts((d) => ({ ...d, [target.id]: t }));
      setPiiWarning(null);
    },
    count: [...text.trim()].length,
    max: QA_ANSWER_MAX,
    problem: text.trim() ? problem : null,
    piiWarning,
    canSubmit: !!target && !problem && !busy && text.trim() !== original,
    busy,
    error: answer.error ? (qaWriteErrorText(isAppError(answer.error) ? answer.error : null, 'answer') ?? errorText(answer.error)) : null,
    submit: () => void submit(),
    // QA-04a-① ✕: 쓴 게 있으면 확인
    cancel: async () => {
      if (target && text.trim() && text !== original && !(await confirm({ title: '작성을 그만둘까요?', message: '쓴 내용은 사라져요', ok: '그만두기', cancel: '계속 쓰기' }))) return;
      if (target)
        setDrafts((d) => {
          const next = { ...d };
          delete next[target.id];
          return next;
        });
      leave();
    },
    dismissMissing: leave,
  };
}
