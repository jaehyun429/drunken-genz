// /card/[id]/ask — 질문 남기기·수정 view (QA-02, 전체 화면 12/10). 로직은 useQaAsk. 디자인 오면 이 파일만
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, Field, Hint, ScreenHeader, WIRE, WireButton } from '@/ui/wire';

import { useQaAsk } from '../useQaAsk';

// TODO(기획): 예시 문구
const EXAMPLE = '예: 인원이 몇 명이었고, 일정은 누가 짰나요? 다시 한다면 무엇을 바꾸고 싶나요?';

export function QaAskScreen() {
  const a = useQaAsk();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title={a.editing ? '질문 수정' : '질문 남기기'} onBack={() => void a.close()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {a.loading ? <Text>불러오는 중…</Text> : null}
        {a.loadError ? <Hint>{a.loadError}</Hint> : null}
        {!a.loading && !a.loadError ? (
          <>
            {/* QA-02-⑤ 질문할 카드 이름 */}
            <Box soft>
              <Text style={{ fontSize: 13, color: WIRE.sub }}>질문할 경험</Text>
              <Text style={{ fontSize: 16, fontWeight: '600', color: WIRE.ink }}>{a.cardName}</Text>
            </Box>
            {a.blocked ? (
              <Hint>{a.blocked}</Hint>
            ) : (
              <>
                <Field value={a.text} onChangeText={a.setText} placeholder={EXAMPLE} multiline maxLength={a.max + 50} invalid={!!a.problem} style={{ minHeight: 160, textAlignVertical: 'top' }} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 12, color: WIRE.sub }}>답변이 달리면 질문을 수정하거나 지울 수 없어요</Text>
                  <Text style={{ fontSize: 12, color: a.problem ? WIRE.ink : WIRE.sub }}>
                    {a.count}/{a.max}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: WIRE.sub }}>질문과 답변은 카드에 공개되고, 질문은 익명 닉네임으로 보여요</Text>
                {a.problem ? <Hint>{a.problem}</Hint> : null}
                {a.piiWarning ? <Hint>{a.piiWarning}</Hint> : null}
                {a.error ? <Hint>{a.error}</Hint> : null}
                <WireButton title={a.busy ? '보내는 중…' : a.editing ? '수정하기' : '보내기'} onPress={a.submit} disabled={!a.canSubmit} />
              </>
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
