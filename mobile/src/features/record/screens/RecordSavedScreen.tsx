// /record/saved — 저장 완료 view. 로직은 useRecordSaved — 디자인(P3, 프로토타입 REC-07a)이 오면 이 파일만 갈아엎는다
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { conditionChips } from '@/features/cards/format';
import { periodOf } from '@/features/explore/parts';
import { ReminderPrompt } from '@/features/notifications/screens/ReminderPrompt';
import { Box, Hint, LinkText, SubLabel, TagBar, WIRE, WireButton } from '@/ui/wire';

import { useRecordSaved } from '../useRecordSaved';

export function RecordSavedScreen() {
  const s = useRecordSaved();
  const e = s.experience.data;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '700', color: WIRE.ink }}>
          저장했어요
        </Text>
        <Text style={{ color: WIRE.sub }}>나만 볼 수 있어요. 이 기록으로 질문을 만들고 있어요 — 조금 뒤 탐색에서 볼 수 있어요.</Text>
        {s.experience.isPending ? <Text>불러오는 중…</Text> : null}
        {s.experience.isError ? <Hint>저장은 됐지만 요약을 못 불러왔어요</Hint> : null}
        {e ? (
          <Box>
            <Text style={{ fontSize: 18, fontWeight: '700', color: WIRE.ink }}>{e.activityName}</Text>
            <TagBar tags={[e.status === 'in_progress' ? '진행 중' : '끝', e.genre, e.type ?? '', e.role, periodOf(e)]} />
            <Group title="주로 한 일" chips={[...e.didChips, ...e.customChips]} />
            <Group title="조건" chips={conditionChips(e.conditions)} />
            <Group title="상황" chips={e.situationChips} />
            <Group title="느낀 점" chips={e.emotionChips} />
            {e.oneLiner ? (
              <>
                <SubLabel>한 줄</SubLabel>
                <Text style={{ color: WIRE.ink }}>{e.oneLiner}</Text>
              </>
            ) : null}
          </Box>
        ) : null}
        {/* REC-07a-④ 진행 중일 때만 (상자 안에서 판단) */}
        {s.id ? <ReminderPrompt experienceId={s.id} onEdit={s.goReminder} /> : null}
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <WireButton title="더 수정하기" kind="secondary" onPress={s.goEdit} disabled={!s.id} />
            <WireButton title="홈으로" onPress={s.goHome} />
          </View>
          <LinkText title="경험 보기 ›" onPress={s.goExperience} disabled={!s.id} />
          {s.canSummarize ? <LinkText title="정리 확인 ›" onPress={s.goSummarize} disabled={!s.id} /> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Group({ title, chips }: { title: string; chips: string[] }) {
  if (!chips.length) return null;
  return (
    <View style={{ gap: 4 }}>
      <SubLabel>{title}</SubLabel>
      <Text style={{ color: WIRE.ink }}>{chips.join(' · ')}</Text>
    </View>
  );
}
