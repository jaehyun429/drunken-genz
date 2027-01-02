// /settings/reminder/[experienceId] — 활동별 리마인드 시트 view (NOTI-02a, REC-09-④). 로직은 useReminderEditor
import { router, useLocalSearchParams, type Href } from 'expo-router';

import { ButtonRow, Chip, ChipGroup, Header, Result, Screen, ScreenScroll, Section, TextField, ToggleRow, Txt } from '@/components';

import { DAY_LABELS, DAY_ORDER } from '../reminder';
import { useReminderEditor } from '../useReminderEditor';

import { PermissionNote } from './PermissionNote';

export function ReminderScreen() {
  const { experienceId } = useLocalSearchParams<{ experienceId: string }>();
  const r = useReminderEditor(experienceId ?? '');
  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/experience/[id]', params: { id: experienceId } } as unknown as Href));
  return (
    <Screen edges={['bottom']}>
      <Header title={r.activityName || '진행 중 활동 리마인드'} onBack={close} backIcon="close" backLabel="닫기" />
      <ScreenScroll gap={5}>
        {r.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {r.loadError ? <Result type="error" title="알림을 못 불러왔어요" description={r.loadError} action={{ label: '다시 시도', onPress: r.retry }} /> : null}
        {!r.loading && !r.loadError && !r.inProgress ? (
          <>
            <Txt color="secondary">끝난 활동이에요 — 기록 알림은 진행 중인 활동에만 와요</Txt>
            <ButtonRow secondary={{ label: '닫기', onPress: close }} />
          </>
        ) : null}
        {!r.loading && !r.loadError && r.inProgress ? (
          <>
            <Txt color="secondary">이번 주 기록이 없으면 이때 알려드려요</Txt>
            <ToggleRow label="리마인드 받기" sub="이 활동만 켜고 꺼요" value={r.on} onChange={r.setOn} disabled={r.saving} />
            <Section title="요일" help="여러 개 고를 수 있어요">
              <ChipGroup>
                {DAY_ORDER.map((d) => (
                  <Chip key={d} label={DAY_LABELS[d]} selected={r.days.includes(d)} onPress={() => r.toggleDay(d)} />
                ))}
              </ChipGroup>
            </Section>
            {/* TODO(디자인): 시간 고르는 모양 (시안은 '오후 9:00' 칸만) — 그때까지 글자 입력 */}
            <Section title="시간">
              <TextField value={r.time} onChangeText={r.setTime} accessibilityLabel="시간" placeholder="21:00" keyboardType="numbers-and-punctuation" maxLength={5} help={r.timeText ? `${r.timeText} · 한국 시간` : '한국 시간'} error={r.problem} />
            </Section>
            {r.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{r.saveError}</Txt> : null}
            <PermissionNote status={r.permission} onOpenSettings={r.openPhoneSettings} />
            <ButtonRow secondary={{ label: '취소', onPress: close }} primary={{ label: r.saving ? '저장하는 중…' : '저장', disabled: !!r.problem || r.saving, onPress: () => r.save(close) }} />
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
