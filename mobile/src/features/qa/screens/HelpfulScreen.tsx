// /card/[id]/qa/[qaId]/helpful — 도움이 된 이유 view (QA-03, 시트). 로직은 useHelpfulForm. 디자인 오면 이 파일만
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, Field, Hint, LinkText, RadioRow, ScreenHeader, WIRE, WireButton } from '@/ui/wire';

import { useHelpfulForm } from '../useHelpfulForm';

export function HelpfulScreen() {
  const a = useHelpfulForm();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['bottom']}>
      <ScreenHeader title="어떤 점이 도움이 됐나요?" onBack={a.close} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {a.loading ? <Text>불러오는 중…</Text> : null}
        {a.unavailable ? <Hint>지금은 남길 수 없는 답변이에요</Hint> : null}
        {!a.loading && !a.unavailable ? (
          a.already ? (
            <>
              <Text style={{ color: WIRE.ink }}>이 답변에는 이미 남겼어요</Text>
              <LinkText title="닫기" onPress={a.close} />
            </>
          ) : (
            <>
              <Box soft>
                <Text style={{ fontSize: 13, color: WIRE.sub }}>작성자 답변</Text>
                <Text numberOfLines={3} style={{ color: WIRE.ink }}>
                  {a.answer}
                </Text>
              </Box>
              {a.chips.map((c) => (
                <RadioRow key={c.label} title={c.label} selected={c.selected} onPress={() => a.pick(c.label)} />
              ))}
              {a.otherOpen ? (
                <>
                  <Field value={a.text} onChangeText={a.setText} placeholder="무엇이 도움이 됐는지 적어 주세요" maxLength={a.max} />
                  <Text style={{ fontSize: 12, color: WIRE.sub, textAlign: 'right' }}>
                    {[...a.text.trim()].length}/{a.max}
                  </Text>
                </>
              ) : null}
              <Text style={{ fontSize: 12, color: WIRE.sub }}>남긴 이유는 작성자에게만 보이고, 누가 남겼는지는 보이지 않아요. 한 번 남기면 바꿀 수 없어요</Text>
              {a.error ? <Hint>{a.error}</Hint> : null}
              <WireButton title={a.busy ? '남기는 중…' : '남기기'} onPress={a.submit} disabled={!a.canSubmit} />
            </>
          )
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
