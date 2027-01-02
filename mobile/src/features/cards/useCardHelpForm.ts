// /card/[id]/helpful 카드가 도움이 된 이유 로직 (QA-03a, 시트) — 모양과 분리. view 는 screens/CardHelpScreen
// 도움이 됐어요를 누른 뒤에 열림 — 반응·담기는 이미 됐고 이유는 건너뛰어도 됨
// TODO(기획): 이유 보기 5개는 답변 👍(QA-03)과 같은 것을 씀. 카드용이 따로 있는지 (J-25)
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText, isAppError, repos } from '@/api';
import { HELPFUL_CHIPS, HELPFUL_OTHER, REACTION_HELPFUL } from '@/constants/choices';
import { helpfulProblem } from '@/features/qa/format';

import { useCardDetail, useCardHelpReason, useSetCardHelpReason } from './hooks';

export function useCardHelpForm() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const ready = repos.cardHelp.ready;
  const detail = useCardDetail(id);
  const d = detail.data;
  const helped = !!d && !d.card.isMine && d.myReaction?.chip === REACTION_HELPFUL;
  const reason = useCardHelpReason(id, helped);
  const send = useSetCardHelpReason(id);
  const [chip, setChip] = useState<string | null>(null);
  const [text, setText] = useState('');
  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/card/[id]', params: { id } } as unknown as Href));
  const loading = ready && (detail.isPending || (helped && reason.isPending));
  const already = !!reason.data || (isAppError(send.error) && send.error.code === 'HELPFUL_ALREADY_SENT');
  const failed = detail.error ?? reason.error;

  return {
    loading,
    // 못 남기는 까닭 (없으면 null)
    blocked: !ready
      ? '이유 남기기는 준비 중이에요'
      : loading
        ? null
        : failed
          ? errorText(failed)
          : d?.card.isMine
            ? '내 카드에는 남길 수 없어요'
            : !helped
              ? '먼저 카드에서 ‘도움이 됐어요’를 눌러 주세요'
              : already
                ? '이 경험에는 이미 이유를 남겼어요'
                : null,
    chips: HELPFUL_CHIPS.map((c) => ({ label: c, selected: chip === c })),
    pick: setChip,
    otherOpen: chip === HELPFUL_OTHER,
    text,
    setText,
    canSubmit: helped && !helpfulProblem(chip, text) && !send.isPending && !already,
    busy: send.isPending,
    error: send.error && !already ? errorText(send.error) : null,
    submit: () => chip && send.mutate({ chip, text: chip === HELPFUL_OTHER ? text.trim() : null }, { onSuccess: close }),
    close,
  };
}
