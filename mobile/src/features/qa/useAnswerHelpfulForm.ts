// /card/[id]/qa/[qaId]/helpful 도움이 된 이유 로직 (QA-03, 시트) — 모양과 분리. view 는 screens/AnswerHelpfulScreen
// 라디오 5개 중 하나, '기타'만 글 필수(80자). 평가·점수가 아니라 무엇이 도움이 됐는지 (POL-14·23). 답변마다 1번 (B-19), 숨기기·취소 없음
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText, isAppError } from '@/api';
import { HELPFUL_CHIPS, HELPFUL_OTHER } from '@/constants/choices';
import { HELPFUL_TEXT_MAX } from '@/constants/limits';
import { useCardDetail } from '@/features/cards/hooks';

import { helpfulProblem } from './format';
import { useAnswerHelpful } from './hooks';

export function useAnswerHelpfulForm() {
  const { id = '', qaId = '' } = useLocalSearchParams<{ id: string; qaId: string }>();
  const detail = useCardDetail(id);
  const send = useAnswerHelpful(id, qaId);
  const [chip, setChip] = useState<string | null>(null);
  const [text, setText] = useState('');
  const qa = detail.data?.qa.find((q) => q.id === qaId) ?? null;
  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/card/[id]', params: { id, qa: qaId } } as unknown as Href));
  const problem = helpfulProblem(chip, text);
  const already = !!qa?.iHelpful || (isAppError(send.error) && send.error.code === 'HELPFUL_ALREADY_SENT');

  return {
    loading: detail.isPending,
    // 답변이 없거나(지워짐) 내 카드면 못 남김 (서버도 400)
    unavailable: !detail.isPending && (!qa || qa.answer === null || !!detail.data?.card.isMine),
    already,
    answer: qa?.answer ?? '',
    chips: HELPFUL_CHIPS.map((c) => ({ label: c, selected: chip === c })),
    pick: setChip,
    otherOpen: chip === HELPFUL_OTHER,
    text,
    setText,
    max: HELPFUL_TEXT_MAX,
    canSubmit: !problem && !send.isPending && !already,
    busy: send.isPending,
    error: send.error && !already ? errorText(send.error) : null,
    submit: () => chip && send.mutate({ chip, text: chip === HELPFUL_OTHER ? text.trim() : null }, { onSuccess: close }),
    close,
  };
}
