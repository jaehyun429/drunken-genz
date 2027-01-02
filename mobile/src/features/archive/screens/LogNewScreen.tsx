// /experience/[id]/log/new — 회차 기록 추가 view (REC-09a). 로직은 useLogNew — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { router } from 'expo-router';

import { ButtonRow, Chip, ChipGroup, Header, InlineNotice, Screen, ScreenScroll, Section, Stack, Surface, TextArea, TextField, Toast, Txt, useToast } from '@/components';
import { EMOTION_CHIPS } from '@/constants/choices';
import { DID_CHIPS_MAX, LOG_EMOTION_MAX, LOG_ONE_LINER_MAX, SITUATION_CHIPS_MAX } from '@/constants/limits';
import { DirectInput } from '@/features/record/screens/StepFields';

import { useLogNew } from '../useLogNew';

export function LogNewScreen() {
  const l = useLogNew();
  const { toast, show } = useToast();
  const f = l.fields;
  const full = (max: number) => show({ message: `${max}개까지 고를 수 있어요` });
  const didTyped = f.customChips;
  const situationTyped = f.situationChips.filter((c) => !l.situationOptions.includes(c));
  const pressDid = (c: string) => void (l.toggleDid(c) || full(DID_CHIPS_MAX));
  const pressSituation = (c: string) => void (l.toggleSituation(c) || full(SITUATION_CHIPS_MAX));
  const pressEmotion = (c: string) => void (l.toggleEmotion(c) || full(LOG_EMOTION_MAX));
  return (
    <Screen edges={['bottom']}>
      <Header title="오늘 기록" onBack={() => router.back()} />
      <ScreenScroll gap={5}>
        {l.experience.isPending ? <Txt>불러오는 중…</Txt> : null}
        {l.ended ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">끝난 활동이에요. 회차 기록은 진행 중인 활동에만 남길 수 있어요</Txt> : null}
        {l.experience.data && !l.ended ? (
          <>
            {l.saveBlocked ? <InlineNotice text="회차 기록 저장은 준비 중이에요. 지금은 화면만 볼 수 있어요" /> : null}
            {/* REC-09a-① 활동 정보는 보기만 */}
            <Surface tone="blue">
              <Txt>{l.title}</Txt>
            </Surface>
            <Section title="날짜" help="기본은 오늘">
              <TextField value={f.logDate} onChangeText={l.setLogDate} placeholder="2026-12-28" keyboardType="numbers-and-punctuation" accessibilityLabel="날짜" />
            </Section>
            <Section title="이번에 한 일" required help={`목록에서 1개 이상, 최대 ${DID_CHIPS_MAX}개`}>
              <ChipGroup>
                {l.didOptions.map((c) => (
                  <Chip key={c} label={c} selected={f.didChips.includes(c)} onPress={() => pressDid(c)} />
                ))}
                {didTyped.map((c) => (
                  <Chip key={`typed-${c}`} label={c} selected onPress={() => pressDid(c)} />
                ))}
                <DirectInput full={l.didFull} onFull={() => full(DID_CHIPS_MAX)} onAdd={(c) => (f.didChips.includes(c) || didTyped.includes(c) ? undefined : pressDid(c))} />
              </ChipGroup>
            </Section>
            <Section title="기억에 남는 상황" required help={`${l.situationFreeInput ? '기타 분야는 직접 입력으로 적어 주세요' : '목록에서 1개 이상'}, 최대 ${SITUATION_CHIPS_MAX}개`}>
              <ChipGroup>
                {l.situationOptions.map((c) => (
                  <Chip key={c} label={c} selected={f.situationChips.includes(c)} onPress={() => pressSituation(c)} />
                ))}
                {situationTyped.map((c) => (
                  <Chip key={`typed-${c}`} label={c} selected onPress={() => pressSituation(c)} />
                ))}
                <DirectInput full={l.situationIsFull} onFull={() => full(SITUATION_CHIPS_MAX)} onAdd={(c) => (f.situationChips.includes(c) ? undefined : pressSituation(c))} />
              </ChipGroup>
            </Section>
            <Section title="그때 어땠나요? (선택)" help={`최대 ${LOG_EMOTION_MAX}개`}>
              <ChipGroup>
                {EMOTION_CHIPS.map((c) => (
                  <Chip key={c} label={c} selected={f.emotionChips.includes(c)} onPress={() => pressEmotion(c)} />
                ))}
              </ChipGroup>
            </Section>
            <Section title="한 줄 (선택)">
              <TextArea value={f.oneLiner} onChangeText={l.setOneLiner} placeholder="예) 재실험이 예상대로 나왔어" maxLength={LOG_ONE_LINER_MAX} accessibilityLabel="한 줄" />
            </Section>
            {/* TODO(소윤): 첫 회차 공개 범위 + '다음 회차도 같은 범위' (결정표 3, B-15) — DB 칸·회차 미리보기 API 뒤. 더 적기·마지막 회차는 기획 */}
          </>
        ) : null}
        {l.errorText ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{l.errorText}</Txt> : null}
        {/* 저장은 스크롤 끝에 — 시트(60% 높이)에서 아래 고정 줄이 가려져서 (12/28 에뮬레이터) */}
        {l.experience.data && !l.ended ? (
          <Stack gap={2}>
            {l.problems.length ? <Txt variant="detailM" color="secondary">{l.problems.join(' · ')}</Txt> : null}
            <ButtonRow primary={{ label: l.saving ? '저장 중…' : '저장', disabled: l.saveBlocked || !!l.problems.length || l.saving, onPress: l.save }} />
          </Stack>
        ) : null}
      </ScreenScroll>
      {toast ? <Toast {...toast} /> : null}
    </Screen>
  );
}
