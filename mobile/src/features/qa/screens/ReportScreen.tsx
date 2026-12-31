// /report — 신고·차단 view (QA-05, 시트). 로직은 useReportForm. 시안은 기획 와이어만 — 부품·토큰으로
import { ButtonRow, Checkbox, Divider, Header, Radio, Screen, ScreenScroll, TextField, Txt } from '@/components';

import { useReportForm } from '../useReportForm';

export function ReportScreen() {
  const a = useReportForm();
  return (
    <Screen edges={['bottom']}>
      <Header title="신고하기" onBack={a.close} backIcon="close" backLabel="닫기" />
      <ScreenScroll gap={3}>
        {a.unsupported ? (
          <>
            <Txt color="secondary">지금은 질문과 작성자 답변만 신고할 수 있어요</Txt>
            <ButtonRow secondary={{ label: '닫기', onPress: a.close }} />
          </>
        ) : (
          <>
            <Txt>이 {a.what}을 신고하는 이유를 골라 주세요</Txt>
            {a.reasons.map((r) => (
              <Radio key={r.label} label={r.label} selected={r.selected} onPress={() => a.pick(r.label)} />
            ))}
            {a.otherOpen ? <TextField value={a.note} onChangeText={a.setNote} accessibilityLabel="신고 사유" placeholder="신고 사유를 적어 주세요" maxLength={a.max} showCount /> : null}
            <Divider />
            {/* QA-05-② 차단 (선택) */}
            <Checkbox label="이 사용자 차단하기" sub="서로의 질문·답변이 보이지 않고, 내 카드에 질문할 수 없어요" selected={a.block} onPress={a.toggleBlock} />
            <Txt variant="detailM" color="secondary">신고한 글은 바로 내 화면에서 숨겨지고, 운영자가 검토한 뒤 삭제하거나 다시 보여요. 누가 신고했는지는 알리지 않아요</Txt>
            {a.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.error}</Txt> : null}
            <ButtonRow primary={{ label: a.busy ? '신고하는 중…' : '신고하기', disabled: !a.canSubmit, onPress: a.submit }} />
          </>
        )}
      </ScreenScroll>
    </Screen>
  );
}
