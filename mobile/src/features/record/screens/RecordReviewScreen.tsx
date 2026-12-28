// /experience/[id]/summarize — 기록 확인 view (REC-08). 로직은 useRecordReview — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QUESTION_STATE_TEXT } from '@/features/question/state';
import { Box, Chip, ChipWrap, Field, Hint, LinkText, ScreenHeader, SubLabel, WIRE, WireButton } from '@/ui/wire';

import { useRecordReview } from '../useRecordReview';

export function RecordReviewScreen() {
  const r = useRecordReview();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="기록 확인" onBack={r.skip} right={<LinkText title="건너뛰기" onPress={r.skip} />} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {r.experience.isPending || !r.fields ? <Text>불러오는 중…</Text> : null}
        {r.experience.isError ? <Hint>기록을 못 불러왔어요</Hint> : null}
        {r.fields ? (
          <>
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: WIRE.ink }}>이렇게 이해했어요</Text>
              <Text style={{ color: WIRE.sub }}>고른 버블이에요. 맞지 않으면 눌러서 바꿔요.</Text>
            </View>
            {/* REC-08-① 이해한 내용: 고른 칩이 켜진 채, 눌러서 끄고 켬 */}
            <Box>
              {r.groups.map((g) => (
                <View key={g.key} style={{ gap: 6 }}>
                  <SubLabel>{g.title}</SubLabel>
                  <ChipWrap>
                    {g.chips.map((c) => (
                      <Chip key={c.label} label={c.label} selected={c.selected} onPress={() => r.toggle(g.key, c.label)} />
                    ))}
                  </ChipWrap>
                </View>
              ))}
              {r.limitHit ? <Hint>한 일은 3개, 상황·감정은 2개까지 고를 수 있어요</Hint> : null}
              {/* TODO(소윤): /summarize 가 생기면 한 줄·보강에서 AI 가 찾은 칩을 켜고 '자동' 표시 */}
              <Text style={{ fontSize: 13, color: WIRE.sub }}>한 줄에서 버블을 찾아 주는 AI 는 준비 중이에요. 지금은 고른 버블만 보여요</Text>
            </Box>
            {/* REC-08-② 더 적어보기 (선택, 최대 2) */}
            <Box soft>
              <Text style={{ fontWeight: '600', color: WIRE.ink }}>더 적어보기 (선택)</Text>
              {r.writeMore.length ? (
                r.writeMore.map((q) => (
                  <View key={q.id} style={{ gap: 6 }}>
                    <Text style={{ color: WIRE.ink }}>{q.text}</Text>
                    <Field value={r.answers[q.id] ?? ''} onChangeText={(t) => r.setAnswer(q.id, t)} placeholder="한 줄로 적어보기" />
                  </View>
                ))
              ) : (
                <Text style={{ color: WIRE.sub }}>{r.questionsState && r.questionsState.kind !== 'done' ? QUESTION_STATE_TEXT[r.questionsState.kind] : '지금은 더 적어볼 질문이 없어요'}</Text>
              )}
              <Text style={{ fontSize: 13, color: WIRE.sub }}>적으면 질문과 관련 경험을 더 잘 찾아드려요 · 넘긴 질문은 홈에 남아요</Text>
            </Box>
            {/* REC-08-③ 내가 쓴 원문 */}
            {r.oneLiner || r.originals.length ? (
              <Box>
                <SubLabel>내가 쓴 한 줄</SubLabel>
                {r.oneLiner ? <Text style={{ color: WIRE.ink }}>“{r.oneLiner}”</Text> : null}
                {r.originals.map((o) => (
                  <Text key={o} style={{ color: WIRE.sub }}>
                    {o}
                  </Text>
                ))}
              </Box>
            ) : null}
            {r.error ? <Hint>{r.error}</Hint> : null}
          </>
        ) : null}
      </ScrollView>
      {/* REC-08-④ */}
      <View style={{ borderTopWidth: 1, borderColor: WIRE.line, padding: 16, flexDirection: 'row', gap: 10 }}>
        <WireButton title="수정할게요" kind="secondary" onPress={r.edit} />
        <WireButton title={r.saving ? '저장 중…' : r.changed ? '맞아요 (바꾼 것 저장)' : '맞아요'} disabled={r.saving || !r.fields} onPress={() => void r.confirm()} />
      </View>
    </SafeAreaView>
  );
}
