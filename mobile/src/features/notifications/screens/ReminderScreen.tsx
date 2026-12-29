// /settings/reminder/[experienceId] — 활동별 리마인드 view (REC-09-④). 로직은 useReminderEditor. 디자인 오면 이 파일만
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, Chip, ChipWrap, Field, Hint, LinkText, ScreenHeader, Section, WIRE, WireButton } from '@/ui/wire';

import { DAY_LABELS, DAY_ORDER } from '../reminder';
import { useReminderEditor } from '../useReminderEditor';

import { PermissionNote } from './PermissionNote';

export function ReminderScreen() {
  const { experienceId } = useLocalSearchParams<{ experienceId: string }>();
  const r = useReminderEditor(experienceId ?? '');
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/experience/[id]', params: { id: experienceId } } as unknown as Href));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="매주 기록 알림" onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {r.loading ? <Text>불러오는 중…</Text> : null}
        {r.loadError ? (
          <Box>
            <Hint>{r.loadError}</Hint>
            <LinkText title="다시 시도" onPress={r.retry} />
          </Box>
        ) : null}
        {!r.loading && !r.loadError ? (
          <>
            <Text style={{ fontSize: 18, fontWeight: '700', color: WIRE.ink }}>{r.activityName}</Text>
            <Text style={{ color: WIRE.sub }}>{r.currentLabel ? `지금: ${r.currentLabel}` : '아직 알림을 받지 않아요'}</Text>
            {!r.inProgress ? (
              <Hint>끝난 활동이에요 — 기록 알림은 진행 중인 활동에만 와요</Hint>
            ) : (
              <>
                <Section title="요일" help="그 주에 이미 기록을 남겼으면 알림이 오지 않아요">
                  <ChipWrap>
                    {DAY_ORDER.map((d) => (
                      <Chip key={d} label={DAY_LABELS[d]} selected={r.days.includes(d)} onPress={() => r.toggleDay(d)} />
                    ))}
                  </ChipWrap>
                </Section>
                <Section title="시간" help="한국 시간 기준">
                  <Field value={r.time} onChangeText={r.setTime} placeholder="21:00" keyboardType="numbers-and-punctuation" maxLength={5} invalid={!!r.problem} />
                </Section>
                {r.problem ? <Hint>{r.problem}</Hint> : null}
                <WireButton title={r.saving ? '저장하는 중…' : r.current ? '이대로 저장' : '받기'} onPress={r.accept} disabled={!!r.problem || r.saving} />
              </>
            )}
            {r.current ? <LinkText title="알림 끄기" onPress={r.turnOff} disabled={r.saving} /> : null}
            {r.saveError ? <Hint>{r.saveError}</Hint> : null}
            {r.done ? <Text style={{ color: WIRE.ink }}>{r.done === 'saved' ? '저장했어요' : '알림을 껐어요'}</Text> : null}
            <View>
              <PermissionNote status={r.permission} onOpenSettings={r.openPhoneSettings} />
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
