// /card/[id]/ask 질문 남기기·수정 로직 (QA-02, 전체 화면) — 모양과 분리. view 는 screens/QaAskScreen
// 보내기 전 연락처 검사(POST /pii-check, Claude 안 부름) → 있으면 경고하고 멈춤 (POL-13). 검사 서버가 실패하면 막지 않음 (서버가 다시 봄)
// ?edit=<qaId> = 내 질문 수정 (답변 전만, 서버도 403)
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText, isAppError } from '@/api';
import { QA_QUESTION_MAX, QA_QUESTION_MIN } from '@/constants/limits';
import { useCardDetail } from '@/features/cards/hooks';
import { usePiiCheck } from '@/features/record/hooks';
import { confirm } from '@/navigation/confirm';

import { lengthProblem, qaWriteErrorText } from './format';
import { useAskQa, useEditQa } from './hooks';

export function useQaAsk() {
  const { id = '', edit } = useLocalSearchParams<{ id: string; edit?: string }>();
  const detail = useCardDetail(id);
  const ask = useAskQa(id);
  const save = useEditQa(id);
  const pii = usePiiCheck();
  const [edited, setEdited] = useState<string | null>(null);
  const [piiWarning, setPiiWarning] = useState<string | null>(null);

  const d = detail.data;
  const editing = edit ? (d?.qa.find((q) => q.id === edit) ?? null) : null;
  const original = editing?.question ?? '';
  const text = edited ?? original;
  const problem = lengthProblem(text, QA_QUESTION_MIN, QA_QUESTION_MAX);
  const busy = ask.isPending || save.isPending || pii.isPending;
  const kind = edit ? 'edit' : 'ask';
  const err = ask.error ?? save.error;

  // 보낼 수 없는 이유 (화면 안 안내, ROUTING 6장 예외)
  const blocked = !d
    ? null
    : d.card.isMine
      ? '내 카드에는 질문할 수 없어요'
      : !edit && !d.card.acceptQuestions
        ? '작성자가 질문을 받지 않아요'
        : edit && (!editing || !editing.isMine)
          ? '수정할 수 없는 질문이에요'
          : editing && editing.answer !== null
            ? '답변이 달려서 질문을 수정하거나 지울 수 없어요'
            : null;

  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/card/[id]', params: { id } } as unknown as Href));

  async function submit() {
    if (problem || blocked || busy) return;
    setPiiWarning(null);
    const found = await pii.mutateAsync(text).catch(() => null);
    if (found?.found.length) {
      // QA-02-③: 보내기 전 경고. 지운 글을 넣어 주고 다시 보게 함
      const ok = await confirm({ title: '연락처·SNS ID 가 들어 있어요', message: '질문은 카드에 공개돼요. 지우고 다시 볼까요?', ok: '지우기', cancel: '그대로 두기' });
      if (ok) setEdited(found.cleaned);
      setPiiWarning('연락처·SNS ID 는 보낼 수 없어요');
      return;
    }
    if (edit) save.mutate({ qaId: edit, question: text.trim() }, { onSuccess: close });
    else ask.mutate(text.trim(), { onSuccess: close });
  }

  return {
    loading: detail.isPending,
    loadError: detail.error ? errorText(detail.error) : null,
    editing: !!edit,
    cardName: d?.card.official?.name ?? d?.card.activityName ?? '',
    text,
    setText: (t: string) => {
      setEdited(t);
      setPiiWarning(null);
    },
    count: [...text.trim()].length,
    max: QA_QUESTION_MAX,
    problem: text.trim() ? problem : null,
    blocked,
    piiWarning,
    canSubmit: !problem && !blocked && !busy,
    busy,
    error: err ? (qaWriteErrorText(isAppError(err) ? err : null, kind) ?? errorText(err)) : null,
    submit: () => void submit(),
    // 쓴 게 있으면 확인 (QA-04a-① 과 같은 말)
    close: async () => {
      if (text.trim() && text !== original && !(await confirm({ title: '작성을 그만둘까요?', message: '쓴 내용은 사라져요', ok: '그만두기', cancel: '계속 쓰기' }))) return;
      close();
    },
  };
}
