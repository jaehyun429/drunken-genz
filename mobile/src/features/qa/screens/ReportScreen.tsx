// /report — 신고·차단 view (QA-05, 시트). 로직은 useReportForm. 시안은 기획 와이어만 — 부품·토큰으로
import { ButtonRow, Checkbox, Divider, Header, Radio, Screen, ScreenScroll, TextField, Txt } from '@/components';

import { useReportForm } from '../useReportForm';

export function ReportScreen() {
  const a = useReportForm();
  return (
    <Screen edges={['bottom']}>
      <Header title="신고하기" onBack={a.close} backIcon="close" backLabel="닫기" />
      <ScreenScroll gap={3}>
        {a.notice ? (
          <>
            <Txt color="secondary">{a.notice}</Txt>
            <ButtonRow secondary={{ label: '닫기', onPress: a.close }} />
          </>
        ) : (
          <>
            <Txt>{a.ask}</Txt>
            {a.reasons.map((r) => (
              <Radio key={r.label} label={r.label} selected={r.selected} onPress={() => a.pick(r.label)} />
            ))}
            {a.otherOpen ? <TextField value={a.note} onChangeText={a.setNote} accessibilityLabel="신고 사유" placeholder="신고 사유를 적어 주세요" maxLength={a.max} showCount /> : null}
            {/* QA-05-② 차단 (선택). AI 질문은 사람이 쓴 글이 아니라 없음 */}
            {a.canBlock ? (
              <>
                <Divider />
                <Checkbox label="이 사용자 차단하기" sub="서로의 질문·답변이 보이지 않고, 내 카드에 질문할 수 없어요" selected={a.block} onPress={a.toggleBlock} />
              </>
            ) : null}
            <Txt variant="detailM" color="secondary">{a.after}</Txt>
            {a.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.error}</Txt> : null}
            <ButtonRow primary={{ label: a.busy ? '신고하는 중…' : '신고하기', disabled: !a.canSubmit, onPress: a.submit }} />
          </>
        )}
      </ScreenScroll>
    </Screen>
  );
}
