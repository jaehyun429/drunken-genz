// /experience/[id]/log/new — 회차 기록 추가 view (REC-09a). 로직은 useLogNew — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EMOTION_CHIPS } from '@/constants/choices';
import { LOG_ONE_LINER_MAX } from '@/constants/limits';
import { Box, Chip, ChipWrap, Field, Hint, ScreenHeader, Section, WIRE, WireButton } from '@/ui/wire';

import { useLogNew } from '../useLogNew';

export function LogNewScreen() {
  const l = useLogNew();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="오늘 기록" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {l.experience.isPending ? <Text>불러오는 중…</Text> : null}
        {l.ended ? <Hint>끝난 활동이에요. 회차 기록은 진행 중인 활동에만 남길 수 있어요</Hint> : null}
        {l.experience.data && !l.ended ? (
          <>
            {/* REC-09a-① 활동 정보는 보기만 */}
            <Box soft>
              <Text style={{ color: WIRE.ink }}>{l.title}</Text>
            </Box>
            <Section title="날짜" help="기본은 오늘">
              <Field value={l.logDate} onChangeText={l.setLogDate} placeholder="2026-12-28" keyboardType="numbers-and-punctuation" />
            </Section>
            <Section title="기억에 남는 상황" required help="1~2개 (지금 DB 기준 — 명세와 다름, 기획 확인 중)">
              <ChipWrap>
                {l.situationOptions.map((c) => (
                  <Chip key={c} label={c} selected={l.situation.includes(c)} onPress={() => l.toggleSituation(c)} />
                ))}
              </ChipWrap>
            </Section>
            <Section title="그때 어땠나요?" required help="1개">
              <ChipWrap>
                {EMOTION_CHIPS.map((c) => (
                  <Chip key={c} label={c} selected={l.emotion.includes(c)} onPress={() => l.toggleEmotion(c)} />
                ))}
              </ChipWrap>
            </Section>
            <Section title="한 줄 (선택)">
              <Field value={l.oneLiner} onChangeText={l.setOneLiner} placeholder="예) 재실험이 예상대로 나왔어" multiline />
              <Text style={{ fontSize: 13, color: WIRE.sub }}>
                {[...l.oneLiner].length} / {LOG_ONE_LINER_MAX}
              </Text>
            </Section>
            {/* TODO(기획): REC-09a-②의 한 일 칩·감정 2개·"칩 1개 또는 한 줄" (B-14), 더 적기·공개 범위·마지막 회차 (B-15) */}
          </>
        ) : null}
        {l.errorText ? <Hint>{l.errorText}</Hint> : null}
        {/* 저장은 스크롤 끝에 — 시트(60% 높이)에서 아래 고정 줄이 가려져서 (12/28 에뮬레이터) */}
        {l.experience.data && !l.ended ? (
          <View style={{ gap: 6 }}>
            {l.problems.length ? <Text style={{ fontSize: 13, color: WIRE.sub }}>{l.problems.join(' · ')}</Text> : null}
            <View style={{ flexDirection: 'row' }}>
              <WireButton title={l.saving ? '저장 중…' : '저장'} disabled={!!l.problems.length || l.saving} onPress={l.save} />
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
