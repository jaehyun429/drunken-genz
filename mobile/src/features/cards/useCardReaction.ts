// 카드 반응 로직 (EXP-02-⑥, POL-36) — 모양과 분리. view 는 screens/CardReactions
// 도움이 됐어요 = 반응 + 담기 → 이유 시트(QA-03a, 건너뛰기). 다시 누르면 취소 확인. 관련성이 부족해요 = 반응만
// 담기 서버가 아직 없으면(repos.cardHelp.ready false) 반응만 보내고 담기·이유·취소는 '준비 중' (팀_질문 R-08)
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText, repos } from '@/api';
import { REACTION_CHIPS, REACTION_HELPFUL, REACTION_LESS } from '@/constants/choices';
import type { CardDetail } from '@/models';

import { useCancelCardHelp, useCardHelpReason, useMarkCardHelp, useReact } from './hooks';

export function useCardReaction(id: string, d: CardDetail) {
  const ready = repos.cardHelp.ready;
  const react = useReact(id);
  const mark = useMarkCardHelp(id);
  const cancel = useCancelCardHelp(id);
  const current = d.myReaction?.chip ?? null;
  const helped = current === REACTION_HELPFUL;
  const reason = useCardHelpReason(id, helped);
  // '관련성이 부족해요'는 "어떤 점이 달랐나요?"를 적고 보냄
  const [lessOpen, setLessOpen] = useState(current === REACTION_LESS);
  const [note, setNote] = useState(current === REACTION_LESS ? (d.myReaction?.note ?? '') : '');
  const [confirm, setConfirm] = useState<'cancel' | 'switch' | null>(null);
  const busy = react.isPending || mark.isPending || cancel.isPending;
  const sent = current === REACTION_LESS && (d.myReaction?.note ?? '') === note.trim();
  const openReason = () => router.push({ pathname: '/card/[id]/helpful', params: { id } } as unknown as Href);

  const press = (chip: string) => {
    // 내 카드에는 못 누름 (서버도 막음). TODO(기획): J-24 확인 중
    if (d.card.isMine || busy) return;
    if (chip === REACTION_LESS) return helped && ready ? setConfirm('switch') : setLessOpen(true);
    if (helped) {
      if (lessOpen) return setLessOpen(false);
      return ready ? setConfirm('cancel') : undefined;
    }
    mark.mutate(undefined, { onSuccess: () => (setLessOpen(false), setNote(''), ready ? openReason() : undefined) });
  };
  const error = mark.error ?? cancel.error ?? react.error;

  return {
    ready,
    helped,
    chips: REACTION_CHIPS.map((label) => ({ label, selected: lessOpen ? label === REACTION_LESS : label === current })),
    press,
    busy,
    // 옛 칩(나도 그랬어 등)으로 남긴 반응은 글로만 — 새로 고르면 바뀜
    legacy: current && !(REACTION_CHIPS as readonly string[]).includes(current) ? current : null,
    reason: reason.data ?? null,
    canAddReason: helped && ready && reason.isSuccess && !reason.data,
    openReason,
    less: { open: lessOpen, note, setNote, sent, sending: react.isPending, send: () => react.mutate({ chip: REACTION_LESS, note: note.trim() || null }) },
    confirm,
    closeConfirm: () => setConfirm(null),
    confirmYes: () => {
      if (confirm === 'cancel') cancel.mutate();
      else setLessOpen(true);
      setConfirm(null);
    },
    error: error ? errorText(error) : null,
  };
}
