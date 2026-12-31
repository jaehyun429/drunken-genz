// /settings/reminder/[experienceId] — 활동별 리마인드 view (REC-09-④). 로직은 useReminderEditor. 시안 없음 — 부품·토큰으로 (P3 12/31)
import { router, useLocalSearchParams, type Href } from 'expo-router';

import { ButtonRow, Chip, ChipGroup, Header, Result, Screen, ScreenScroll, Section, Stack, TextButton, TextField, Txt } from '@/components';

import { DAY_LABELS, DAY_ORDER } from '../reminder';
import { useReminderEditor } from '../useReminderEditor';

import { PermissionNote } from './PermissionNote';

export function ReminderScreen() {
  const { experienceId } = useLocalSearchParams<{ experienceId: string }>();
  const r = useReminderEditor(experienceId ?? '');
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/experience/[id]', params: { id: experienceId } } as unknown as Href));
  return (
    <Screen>
      <Header title="매주 기록 알림" onBack={back} />
      <ScreenScroll gap={5}>
        {r.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {r.loadError ? <Result type="error" title="알림을 못 불러왔어요" description={r.loadError} action={{ label: '다시 시도', onPress: r.retry }} /> : null}
        {!r.loading && !r.loadError ? (
          <>
            <Stack gap={1}>
              <Txt variant="heading3B">{r.activityName}</Txt>
              <Txt color="secondary">{r.currentLabel ? `지금: ${r.currentLabel}` : '아직 알림을 받지 않아요'}</Txt>
            </Stack>
            {!r.inProgress ? (
              <Txt color="secondary">끝난 활동이에요 — 기록 알림은 진행 중인 활동에만 와요</Txt>
            ) : (
              <>
                <Section title="요일" help="그 주에 이미 기록을 남겼으면 알림이 오지 않아요">
                  <ChipGroup>
                    {DAY_ORDER.map((d) => (
                      <Chip key={d} label={DAY_LABELS[d]} selected={r.days.includes(d)} onPress={() => r.toggleDay(d)} />
                    ))}
                  </ChipGroup>
                </Section>
                <Section title="시간" help="한국 시간 기준">
                  <TextField value={r.time} onChangeText={r.setTime} accessibilityLabel="시간" placeholder="21:00" keyboardType="numbers-and-punctuation" maxLength={5} error={r.problem} />
                </Section>
                <ButtonRow primary={{ label: r.saving ? '저장하는 중…' : r.current ? '이대로 저장' : '받기', disabled: !!r.problem || r.saving, onPress: r.accept }} />
              </>
            )}
            {r.current ? <TextButton label="알림 끄기" onPress={r.turnOff} disabled={r.saving} /> : null}
            {r.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{r.saveError}</Txt> : null}
            {r.done ? <Txt accessibilityLiveRegion="polite">{r.done === 'saved' ? '저장했어요' : '알림을 껐어요'}</Txt> : null}
            <PermissionNote status={r.permission} onOpenSettings={r.openPhoneSettings} />
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
