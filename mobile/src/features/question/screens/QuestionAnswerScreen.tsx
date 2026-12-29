// /question/[id]/answer — 더 적어보기 답 view (N8, sheet). 로직은 useQuestionAnswer. 디자인 오면 이 파일만
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, Field, Hint, ScreenHeader, WIRE, WireButton } from '@/ui/wire';

import { useQuestionAnswer } from '../useQuestionAnswer';

export function QuestionAnswerScreen() {
  const a = useQuestionAnswer();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['bottom']}>
      <ScreenHeader title="더 적어보기" onBack={a.close} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {a.loading ? <Text>불러오는 중…</Text> : null}
        {a.loadError ? <Hint>{a.loadError}</Hint> : null}
        {a.notWriteMore ? <Hint>더 적어보기 질문이 아니에요</Hint> : null}
        {!a.loading && !a.loadError && !a.notWriteMore ? (
          <>
            <Box soft>
              <Text style={{ color: WIRE.ink, fontWeight: '600' }}>{a.questionText}</Text>
              {a.from ? <Text style={{ fontSize: 12, color: WIRE.sub }}>{a.from}</Text> : null}
            </Box>
            <Field value={a.text} onChangeText={a.setText} placeholder="한 줄로 적어 주세요" maxLength={a.max} multiline />
            <Text style={{ fontSize: 12, color: WIRE.sub }}>
              적으면 질문과 관련 경험을 더 잘 찾아드려요 · {[...a.text.trim()].length}/{a.max}
            </Text>
            {a.saveError ? <Hint>{a.saveError}</Hint> : null}
            <WireButton title={a.saving ? '저장하는 중…' : a.answered ? '고쳐서 저장' : '저장'} onPress={a.save} disabled={!a.canSave} />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
