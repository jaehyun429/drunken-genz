// /report — 신고·차단 view (QA-05, 시트). 로직은 useReportForm. 디자인 오면 이 파일만
import { Pressable, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Field, Hint, LinkText, RadioRow, ScreenHeader, WIRE, WireButton } from '@/ui/wire';

import { useReportForm } from '../useReportForm';

export function ReportScreen() {
  const a = useReportForm();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['bottom']}>
      <ScreenHeader title="신고하기" onBack={a.close} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {a.unsupported ? (
          <>
            <Hint>지금은 질문과 작성자 답변만 신고할 수 있어요</Hint>
            <LinkText title="닫기" onPress={a.close} />
          </>
        ) : (
          <>
            <Text style={{ color: WIRE.sub }}>이 {a.what}을 신고하는 이유를 골라 주세요</Text>
            {a.reasons.map((r) => (
              <RadioRow key={r.label} title={r.label} selected={r.selected} onPress={() => a.pick(r.label)} />
            ))}
            {a.otherOpen ? (
              <>
                <Field value={a.note} onChangeText={a.setNote} placeholder="신고 사유를 적어 주세요" maxLength={a.max} />
                <Text style={{ fontSize: 12, color: WIRE.sub, textAlign: 'right' }}>
                  {[...a.note.trim()].length}/{a.max}
                </Text>
              </>
            ) : null}
            {/* QA-05-② 차단 (선택) */}
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: a.block }} onPress={a.toggleBlock} style={{ flexDirection: 'row', gap: 8, paddingVertical: 8 }}>
              <Text style={{ color: WIRE.ink }}>{a.block ? '☑' : '☐'}</Text>
              <Text style={{ flex: 1, color: WIRE.ink }}>이 사용자 차단하기 — 서로의 질문·답변이 보이지 않고, 내 카드에 질문할 수 없어요</Text>
            </Pressable>
            <Text style={{ fontSize: 12, color: WIRE.sub }}>신고한 글은 바로 내 화면에서 숨겨지고, 운영자가 검토한 뒤 삭제하거나 다시 보여요. 누가 신고했는지는 알리지 않아요</Text>
            {a.error ? <Hint>{a.error}</Hint> : null}
            <WireButton title={a.busy ? '신고하는 중…' : '신고하기'} onPress={a.submit} disabled={!a.canSubmit} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
