// /card/[id]/ask — 질문 남기기·수정 view (QA-02, 전체 화면 12/10). 로직은 useQaAsk. 시안은 기획 와이어만 — 부품·토큰으로
import { ButtonRow, Header, LabeledText, Screen, ScreenScroll, Surface, TextArea, Txt } from '@/components';

import { useQaAsk } from '../useQaAsk';

// TODO(기획): 예시 문구
const EXAMPLE = '예: 인원이 몇 명이었고, 일정은 누가 짰나요? 다시 한다면 무엇을 바꾸고 싶나요?';
const FIELD_HEIGHT = 160;

export function QaAskScreen() {
  const a = useQaAsk();
  return (
    <Screen>
      <Header title={a.editing ? '질문 수정' : '질문 남기기'} onBack={() => void a.close()} />
      <ScreenScroll gap={3}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.loadError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.loadError}</Txt> : null}
        {!a.loading && !a.loadError ? (
          <>
            {/* QA-02-⑤ 질문할 카드 이름 */}
            <Surface tone="blue">
              <LabeledText label="질문할 경험" values={[a.cardName]} />
            </Surface>
            {a.blocked ? (
              <Txt color="secondary">{a.blocked}</Txt>
            ) : (
              <>
                <TextArea value={a.text} onChangeText={a.setText} accessibilityLabel="질문" placeholder={EXAMPLE} maxLength={a.max} minHeight={FIELD_HEIGHT} />
                {[a.problem, a.piiWarning, a.error].filter(Boolean).map((m) => (
                  <Txt key={m} variant="detailM" color="error" accessibilityLiveRegion="polite">{m}</Txt>
                ))}
                <Txt variant="detailM" color="secondary">답변이 달리면 질문을 수정하거나 지울 수 없어요</Txt>
                <Txt variant="detailM" color="secondary">질문과 답변은 카드에 공개되고, 질문은 익명 닉네임으로 보여요</Txt>
                <ButtonRow primary={{ label: a.busy ? '보내는 중…' : a.editing ? '수정하기' : '보내기', disabled: !a.canSubmit, onPress: a.submit }} />
              </>
            )}
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
