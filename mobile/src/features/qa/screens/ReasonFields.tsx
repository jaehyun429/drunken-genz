// 도움이 된 이유 고르기 (라디오 5개 + '기타' 글) — 답변 👍(QA-03)와 카드 도움이 됐어요(QA-03a)가 같이 씀
import { Radio, TextField } from '@/components';
import { HELPFUL_TEXT_MAX } from '@/constants/limits';

type Props = { chips: { label: string; selected: boolean }[]; pick: (label: string) => void; otherOpen: boolean; text: string; setText: (v: string) => void };

export function ReasonFields({ chips, pick, otherOpen, text, setText }: Props) {
  return (
    <>
      {chips.map((c) => (
        <Radio key={c.label} label={c.label} selected={c.selected} onPress={() => pick(c.label)} />
      ))}
      {otherOpen ? <TextField value={text} onChangeText={setText} accessibilityLabel="도움이 된 이유" placeholder="무엇이 도움이 됐는지 적어 주세요" maxLength={HELPFUL_TEXT_MAX} showCount /> : null}
    </>
  );
}
