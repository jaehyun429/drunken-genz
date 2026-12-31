// /experience/[id]/log/new — 회차 기록 추가 view (REC-09a). 로직은 useLogNew — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { router } from 'expo-router';

import { ButtonRow, Chip, ChipGroup, Header, Screen, ScreenScroll, Section, Stack, Surface, TextArea, TextField, Txt } from '@/components';
import { EMOTION_CHIPS } from '@/constants/choices';
import { LOG_ONE_LINER_MAX } from '@/constants/limits';

import { useLogNew } from '../useLogNew';

export function LogNewScreen() {
  const l = useLogNew();
  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="오늘 기록" onBack={() => router.back()} />
      <ScreenScroll gap={5}>
        {l.experience.isPending ? <Txt>불러오는 중…</Txt> : null}
        {l.ended ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">끝난 활동이에요. 회차 기록은 진행 중인 활동에만 남길 수 있어요</Txt> : null}
        {l.experience.data && !l.ended ? (
          <>
            {/* REC-09a-① 활동 정보는 보기만 */}
            <Surface tone="blue">
              <Txt>{l.title}</Txt>
            </Surface>
            <Section title="날짜" help="기본은 오늘">
              <TextField value={l.logDate} onChangeText={l.setLogDate} placeholder="2026-12-28" keyboardType="numbers-and-punctuation" accessibilityLabel="날짜" />
            </Section>
            <Section title="기억에 남는 상황" required help="1~2개 (지금 DB 기준 — 명세와 다름, 기획 확인 중)">
              <ChipGroup>
                {l.situationOptions.map((c) => (
                  <Chip key={c} label={c} selected={l.situation.includes(c)} onPress={() => l.toggleSituation(c)} />
                ))}
              </ChipGroup>
            </Section>
            <Section title="그때 어땠나요?" required help="1개">
              <ChipGroup>
                {EMOTION_CHIPS.map((c) => (
                  <Chip key={c} label={c} selected={l.emotion.includes(c)} onPress={() => l.toggleEmotion(c)} />
                ))}
              </ChipGroup>
            </Section>
            <Section title="한 줄 (선택)">
              <TextArea value={l.oneLiner} onChangeText={l.setOneLiner} placeholder="예) 재실험이 예상대로 나왔어" maxLength={LOG_ONE_LINER_MAX} accessibilityLabel="한 줄" />
            </Section>
            {/* TODO(기획): REC-09a-②의 한 일 칩·감정 2개·"칩 1개 또는 한 줄" (B-14), 더 적기·공개 범위·마지막 회차 (B-15) */}
          </>
        ) : null}
        {l.errorText ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{l.errorText}</Txt> : null}
        {/* 저장은 스크롤 끝에 — 시트(60% 높이)에서 아래 고정 줄이 가려져서 (12/28 에뮬레이터) */}
        {l.experience.data && !l.ended ? (
          <Stack gap={2}>
            {l.problems.length ? <Txt variant="detailM" color="secondary">{l.problems.join(' · ')}</Txt> : null}
            <ButtonRow primary={{ label: l.saving ? '저장 중…' : '저장', disabled: !!l.problems.length || l.saving, onPress: l.save }} />
          </Stack>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
