// 카드 반응 view (EXP-02-⑥). 로직은 useCardReaction. 남의 카드에만 그린다. TODO(디자인): EXP-02b 시안이 오면 이 파일만
import { useState } from 'react';

import { ButtonRow, Chip, ChipGroup, InlineNotice, Popup, Stack, TextButton, TextField, Txt } from '@/components';
import { CHIP_NOTE_MAX } from '@/constants/limits';
import type { CardDetail } from '@/models';

import { useCardReaction } from '../useCardReaction';

// TODO(기획): 문구 임시
const REACTION_INFO = '남겨주신 반응으로 나와 더 잘 맞는 경험을 찾아드려요. 작성자에게는 경험을 더 나눌 힘이 돼요.';
const CONFIRM = {
  cancel: { title: '도움이 됐어요를 취소할까요?', description: '담은 경험에서도 빠지고, 남긴 이유도 같이 지워져요.', yes: '취소하기' },
  switch: { title: '관련성이 부족해요로 바꿀까요?', description: '반응을 남기면 담은 경험에서 빠지고, 남긴 이유도 같이 지워져요.', yes: '바꾸기' },
} as const;

export function CardReactions({ id, d }: { id: string; d: CardDetail }) {
  const a = useCardReaction(id, d);
  const [infoOpen, setInfoOpen] = useState(false);
  const c = CONFIRM[a.confirm ?? 'cancel'];
  return (
    <Stack gap={2}>
      <Stack row align="center">
        <Txt variant="heading4B" flex>이 경험은 나에게</Txt>
        <TextButton size="small" label={infoOpen ? '안내 닫기' : '안내'} accessibilityLabel="반응 안내" onPress={() => setInfoOpen((o) => !o)} />
      </Stack>
      {infoOpen ? <InlineNotice text={REACTION_INFO} /> : null}
      {a.legacy ? <Txt variant="detailM" color="secondary">예전에 남긴 반응 · {a.legacy}</Txt> : null}
      <ChipGroup>
        {a.chips.map((x) => (
          <Chip key={x.label} label={x.label} selected={x.selected} onPress={() => a.press(x.label)} />
        ))}
      </ChipGroup>
      {a.helped && !a.less.open ? (
        <Txt variant="detailM" color="secondary" accessibilityLiveRegion="polite">
          {a.ready ? '내 경험의 ‘도움이 된 경험’에 담았어요' : '반응을 남겼어요. 담아 두기와 취소는 준비 중이에요'}
        </Txt>
      ) : null}
      {a.reason && !a.less.open ? <Txt variant="detailM" color="secondary">남긴 이유 · {a.reason.text ?? a.reason.chip}</Txt> : null}
      {a.canAddReason && !a.less.open ? <TextButton label="이유 남기기" showChevron onPress={a.openReason} /> : null}
      {a.less.open ? (
        <>
          <TextField value={a.less.note} onChangeText={a.less.setNote} accessibilityLabel="어떤 점이 달랐나요 (선택)" placeholder="어떤 점이 달랐나요? (선택)" maxLength={CHIP_NOTE_MAX} showCount />
          <ButtonRow primary={{ label: a.less.sending ? '보내는 중…' : a.less.sent ? '남겼어요' : '반응 남기기', disabled: a.busy || a.less.sent, onPress: a.less.send }} />
        </>
      ) : null}
      {a.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">반응을 바꾸지 못했어요 ({a.error})</Txt> : null}
      <Popup visible={a.confirm !== null} title={c.title} description={c.description} confirm={{ label: c.yes, onPress: a.confirmYes }} cancel={{ label: '그대로 두기', onPress: a.closeConfirm }} />
    </Stack>
  );
}
