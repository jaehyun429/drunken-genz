// /card/[id]/qa/[qaId]/helpful — 도움이 된 이유 view (QA-03, 시트). 로직은 useAnswerHelpfulForm. 시안은 기획 와이어만 — 부품·토큰으로
import { ButtonRow, Header, Radio, Screen, ScreenScroll, Surface, TextField, Txt } from '@/components';

import { useAnswerHelpfulForm } from '../useAnswerHelpfulForm';

export function AnswerHelpfulScreen() {
  const a = useAnswerHelpfulForm();
  return (
    <Screen edges={['bottom']}>
      <Header title="어떤 점이 도움이 됐나요?" onBack={a.close} backIcon="close" backLabel="닫기" />
      <ScreenScroll gap={3}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.unavailable ? <Txt color="secondary">지금은 남길 수 없는 답변이에요</Txt> : null}
        {!a.loading && !a.unavailable ? (
          a.already ? (
            <>
              <Txt>이 답변에는 이미 남겼어요</Txt>
              <ButtonRow secondary={{ label: '닫기', onPress: a.close }} />
            </>
          ) : (
            <>
              <Surface tone="blue" gap={1}>
                <Txt variant="detailB" color="secondary">작성자 답변</Txt>
                <Txt numberOfLines={3}>{a.answer}</Txt>
              </Surface>
              {a.chips.map((c) => (
                <Radio key={c.label} label={c.label} selected={c.selected} onPress={() => a.pick(c.label)} />
              ))}
              {a.otherOpen ? <TextField value={a.text} onChangeText={a.setText} accessibilityLabel="도움이 된 이유" placeholder="무엇이 도움이 됐는지 적어 주세요" maxLength={a.max} showCount /> : null}
              <Txt variant="detailM" color="secondary">남긴 이유는 작성자에게만 보이고, 누가 남겼는지는 보이지 않아요. 한 번 남기면 바꿀 수 없어요</Txt>
              {a.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.error}</Txt> : null}
              <ButtonRow primary={{ label: a.busy ? '남기는 중…' : '남기기', disabled: !a.canSubmit, onPress: a.submit }} />
            </>
          )
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
