// /card/[id]/helpful — 카드가 도움이 된 이유 view (QA-03a, 시트). 로직은 useCardHelpForm. TODO(디자인): 시안이 오면 이 파일만
import { ButtonRow, Header, Screen, ScreenScroll, Txt } from '@/components';
import { ReasonFields } from '@/features/qa/screens/ReasonFields';

import { useCardHelpForm } from '../useCardHelpForm';

export function CardHelpScreen() {
  const a = useCardHelpForm();
  return (
    <Screen edges={['bottom']}>
      <Header title="어떤 점이 도움이 됐나요?" onBack={a.close} backIcon="close" backLabel="닫기" />
      <ScreenScroll gap={3}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.blocked ? (
          <>
            <Txt>{a.blocked}</Txt>
            <ButtonRow secondary={{ label: '닫기', onPress: a.close }} />
          </>
        ) : null}
        {!a.loading && !a.blocked ? (
          <>
            <Txt color="secondary">경험은 이미 담았어요. 이유는 건너뛰어도 돼요</Txt>
            <ReasonFields {...a} />
            <Txt variant="detailM" color="secondary">남긴 이유는 작성자에게만 보이고, 누가 남겼는지는 보이지 않아요</Txt>
            {a.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.error}</Txt> : null}
            <ButtonRow secondary={{ label: '건너뛰기', disabled: a.busy, onPress: a.close }} primary={{ label: a.busy ? '남기는 중…' : '남기기', disabled: !a.canSubmit, onPress: a.submit }} />
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
