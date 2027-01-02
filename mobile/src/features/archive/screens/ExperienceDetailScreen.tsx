// /experience/[id] — 내 경험 상세 view (12/28). 기록 내용 전부 + 할 수 있는 것(⋯ 메뉴와 같음). 로직: useMyExperience·useExperienceMenu
// 회차 목록·흐름 요약(REC-09)은 T5c·서버 뒤
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { Button, ButtonRow, Header, LabeledText, Screen, ScreenScroll, Stack, Surface, TagRow, TextButton, TextField, Txt } from '@/components';
import { isAppError } from '@/api';
import { CONDITION_KEYS, CONDITION_LABELS } from '@/constants/choices';
import { periodOf } from '@/features/explore/parts';
import { ReminderPrompt } from '@/features/notifications/screens/ReminderPrompt';
import type { MyExperience } from '@/models';

import { useAllMyQuestions, useMyExperience } from '../hooks';
import { answeredWriteMore } from '../writeMore';
import { useActivityLogs } from '../useActivityLogs';
import { useExperienceMenu } from '../useExperienceMenu';

import { MenuSheet } from './ArchiveScreen';
import { ExperienceBadges } from './ExperienceBadges';

export function ExperienceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useMyExperience(id);
  const [menuOpen, setMenuOpen] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/archive' as Href));
  const menu = useExperienceMenu(() => {
    setMenuOpen(false);
    back();
  });
  const e = q.data;
  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="내 경험" onBack={back} action={e ? { icon: 'meatball', accessibilityLabel: '메뉴', onPress: () => setMenuOpen(true) } : undefined} />
      <ScreenScroll gap={4}>
        {q.isPending ? <Txt>불러오는 중…</Txt> : null}
        {q.isError ? (
          <>
            <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{isAppError(q.error) && q.error.code === 'NOT_FOUND' ? '볼 수 없는 기록이에요 (지워졌거나 내 기록이 아니에요)' : `기록을 못 불러왔어요 (${isAppError(q.error) ? q.error.code : ''})`}</Txt>
            {isAppError(q.error) && q.error.code === 'NOT_FOUND' ? null : <TextButton label="다시 시도" onPress={() => void q.refetch()} />}
          </>
        ) : null}
        {e ? <Body e={e} items={menu.itemsFor(e)} /> : null}
        {menu.errorText ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{menu.errorText}</Txt> : null}
      </ScreenScroll>
      <MenuSheet e={menuOpen ? (e ?? null) : null} items={e ? menu.itemsFor(e) : []} onClose={() => setMenuOpen(false)} />
    </Screen>
  );
}

function Body({ e, items }: { e: MyExperience; items: ReturnType<ReturnType<typeof useExperienceMenu>['itemsFor']> }) {
  const questions = useAllMyQuestions();
  const mine = (questions.data ?? []).filter((x) => x.experienceId === e.id);
  const count = mine.length;
  // 더 적어보기에 내가 쓴 답 (01/02 지은 결정 4, B-16). 내 화면에만 — 공개 카드·미리보기 응답에는 없음
  const answers = answeredWriteMore(mine);
  const act = (key: string) => items.find((i) => i.key === key)?.onPress();
  const notes = [...Object.entries(e.didNotes), ...Object.entries(e.situationNotes)].filter(([, n]) => n.trim());
  return (
    <>
      <Stack gap={2}>
        <Txt variant="heading3B">{e.activityName}</Txt>
        <Txt color="secondary">{[periodOf(e), e.role, e.place].filter(Boolean).join(' · ')}</Txt>
        <Stack row wrap gap={1}>
          <ExperienceBadges e={e} more />
        </Stack>
      </Stack>
      <ButtonRow secondary={{ label: '수정하기', onPress: () => act('edit') }} primary={{ label: `질문 ${count}개 보기`, onPress: () => act('questions') }} />
      <Surface>
        <LabeledText label="주로 한 일" values={[...e.didChips, ...e.customChips]} />
        {CONDITION_KEYS.map((k) => {
          const v = e.conditions[k];
          return <LabeledText key={k} label={CONDITION_LABELS[k]} values={Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []} />;
        })}
        <LabeledText label="상황" values={e.situationChips} />
        <LabeledText label="느낀 점" values={e.emotionChips} />
        <LabeledText label="한 줄" values={[e.oneLiner]} />
        {notes.length ? (
          <Stack gap={1}>
            <Txt variant="detailB" color="secondary">보강</Txt>
            {notes.map(([chip, n]) => (
              <Txt key={chip}>
                {chip}: {n}
              </Txt>
            ))}
          </Stack>
        ) : null}
      </Surface>
      {answers.length ? (
        <Surface>
          <Txt variant="detailB" color="secondary">더 적어보기 · 나만 볼 수 있어요</Txt>
          {answers.map((a) => (
            <Stack gap={1} key={a.id}>
              <Txt variant="bodyB">{a.text}</Txt>
              <Txt>{a.answer}</Txt>
            </Stack>
          ))}
        </Surface>
      ) : null}
      <Stack row gap={5}>
        <TextButton label="공개 설정" showChevron onPress={() => act('publish')} />
        <TextButton label="내보내기" showChevron onPress={() => act('export')} />
      </Stack>
      {/* REC-09 진행 중 활동: 흐름 요약·회차 목록·오늘 기록·끝으로 바꾸기. 끝난 활동도 남은 회차는 보기만 */}
      <ActivityPart e={e} />
    </>
  );
}

function ActivityPart({ e }: { e: MyExperience }) {
  const a = useActivityLogs(e);
  const inProgress = e.status === 'in_progress';
  if (!inProgress && !a.items.length) return null;
  return (
    <Stack gap={3}>
      {inProgress ? (
        <Surface tone="blue">
          <Txt variant="detailB" color="secondary">흐름 요약</Txt>
          {/* TODO(소윤): /flow-summary 가 생기면 회차 2개 이상일 때 요약 문장 */}
          <Txt>{a.flowText}</Txt>
        </Surface>
      ) : null}
      <Stack row>
        <Txt variant="heading4B" flex>회차 기록 {a.items.length}</Txt>
        {inProgress ? (
          <Button variant="outline" size="small" leftIcon="plus" label="오늘 기록" onPress={() => router.push({ pathname: '/experience/[id]/log/new', params: { id: e.id } } as unknown as Href)} />
        ) : null}
      </Stack>
      {a.logs.isPending ? <Txt>불러오는 중…</Txt> : null}
      {a.logs.isError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">회차 기록을 못 불러왔어요</Txt> : null}
      {a.items.map(({ log, title }) => (
        // TODO(ROUTING): 회차 수정 주소가 없음 (REC-09a "값이 채워진 상태로 열기") — 정해지면 눌러서 수정
        <Surface key={log.id}>
          <Txt variant="detailM" color="secondary">{title}</Txt>
          {log.oneLiner ? <Txt>{log.oneLiner}</Txt> : null}
          <TagRow tags={[...log.didChips, ...log.situationChips, ...log.emotionChips]} />
        </Surface>
      ))}
      {inProgress ? (
        <>
          {/* REC-09-④ */}
          <ReminderPrompt experienceId={e.id} onEdit={() => router.push({ pathname: '/settings/reminder/[experienceId]', params: { experienceId: e.id } } as unknown as Href)} />
          {a.endOpen ? (
            <Surface>
              <Txt variant="bodyB">이 활동을 끝으로 바꿀까요?</Txt>
              <TextField value={a.endMonth.replace('-', '.')} onChangeText={a.setEndMonth} placeholder="끝난 달 (2026.12)" keyboardType="numbers-and-punctuation" accessibilityLabel="끝난 달" error={a.endError} />
              <ButtonRow secondary={{ label: '취소', onPress: () => a.setEndOpen(false) }} primary={{ label: a.ending ? '바꾸는 중…' : '끝으로 바꾸기', disabled: a.ending, onPress: a.end }} />
            </Surface>
          ) : (
            <ButtonRow secondary={{ label: '이 활동을 끝으로 바꾸기', onPress: () => a.setEndOpen(true) }} />
          )}
        </>
      ) : null}
    </Stack>
  );
}
