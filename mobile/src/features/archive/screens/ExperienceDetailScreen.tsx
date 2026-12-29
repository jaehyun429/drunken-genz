// /experience/[id] — 내 경험 상세 view (12/28). 기록 내용 전부 + 할 수 있는 것(⋯ 메뉴와 같음). 로직: useMyExperience·useExperienceMenu
// 회차 목록·흐름 요약(REC-09)은 T5c·서버 뒤
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { CONDITION_KEYS, CONDITION_LABELS } from '@/constants/choices';
import { periodOf } from '@/features/explore/parts';
import { ReminderPrompt } from '@/features/notifications/screens/ReminderPrompt';
import type { MyExperience } from '@/models';
import { Box, Field, Hint, LinkText, ScreenHeader, SubLabel, TagBar, WIRE, WireButton } from '@/ui/wire';

import { useAllMyQuestions, useMyExperience } from '../hooks';
import { useActivityLogs } from '../useActivityLogs';
import { VISIBILITY_LABEL } from '../useArchive';
import { useExperienceMenu } from '../useExperienceMenu';

import { MenuSheet } from './ArchiveScreen';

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
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader
        title="내 경험"
        onBack={back}
        right={
          e ? (
            <Pressable accessibilityRole="button" accessibilityLabel="메뉴" onPress={() => setMenuOpen(true)} hitSlop={12}>
              <Text style={{ fontSize: 22, color: WIRE.sub }}>⋯</Text>
            </Pressable>
          ) : null
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {q.isPending ? <Text>불러오는 중…</Text> : null}
        {q.isError ? (
          <>
            <Hint>{isAppError(q.error) && q.error.code === 'NOT_FOUND' ? '볼 수 없는 기록이에요 (지워졌거나 내 기록이 아니에요)' : `기록을 못 불러왔어요 (${isAppError(q.error) ? q.error.code : ''})`}</Hint>
            {isAppError(q.error) && q.error.code === 'NOT_FOUND' ? null : <LinkText title="다시 시도" onPress={() => void q.refetch()} />}
          </>
        ) : null}
        {e ? <Body e={e} items={menu.itemsFor(e)} /> : null}
        {menu.errorText ? <Hint>{menu.errorText}</Hint> : null}
      </ScrollView>
      <MenuSheet e={menuOpen ? (e ?? null) : null} items={e ? menu.itemsFor(e) : []} onClose={() => setMenuOpen(false)} />
    </SafeAreaView>
  );
}

function Body({ e, items }: { e: MyExperience; items: ReturnType<ReturnType<typeof useExperienceMenu>['itemsFor']> }) {
  const questions = useAllMyQuestions();
  const count = (questions.data ?? []).filter((x) => x.experienceId === e.id).length;
  const act = (key: string) => items.find((i) => i.key === key)?.onPress();
  const notes = [...Object.entries(e.didNotes), ...Object.entries(e.situationNotes)].filter(([, n]) => n.trim());
  return (
    <>
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 22, fontWeight: '700', color: WIRE.ink }}>{e.activityName}</Text>
        <Text style={{ color: WIRE.sub }}>{[periodOf(e), e.role, e.place].filter(Boolean).join(' · ')}</Text>
        <TagBar tags={[e.status === 'in_progress' ? '진행 중' : '끝', VISIBILITY_LABEL[e.visibility] ?? '나만 보기', e.genre, e.type ?? '', e.pinned ? '📌 고정' : '']} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <WireButton title="수정하기" kind="secondary" onPress={() => act('edit')} />
        <WireButton title={`질문 ${count}개 보기`} onPress={() => act('questions')} />
      </View>
      <Box>
        <Group title="주로 한 일" chips={[...e.didChips, ...e.customChips]} />
        {CONDITION_KEYS.map((k) => {
          const v = e.conditions[k];
          return <Group key={k} title={CONDITION_LABELS[k]} chips={Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []} />;
        })}
        <Group title="상황" chips={e.situationChips} />
        <Group title="느낀 점" chips={e.emotionChips} />
        {e.oneLiner ? (
          <View style={{ gap: 4 }}>
            <SubLabel>한 줄</SubLabel>
            <Text style={{ color: WIRE.ink }}>{e.oneLiner}</Text>
          </View>
        ) : null}
        {notes.length ? (
          <View style={{ gap: 4 }}>
            <SubLabel>보강</SubLabel>
            {notes.map(([chip, n]) => (
              <Text key={chip} style={{ color: WIRE.ink }}>
                {chip}: {n}
              </Text>
            ))}
          </View>
        ) : null}
      </Box>
      <View style={{ gap: 12 }}>
        <LinkText title="공개 설정 ›" onPress={() => act('publish')} />
        <LinkText title="내보내기 ›" onPress={() => act('export')} />
      </View>
      {/* REC-09 진행 중 활동: 흐름 요약·회차 목록·오늘 기록·끝으로 바꾸기. 끝난 활동도 남은 회차는 보기만 */}
      <ActivityPart e={e} />
    </>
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

function ActivityPart({ e }: { e: MyExperience }) {
  const a = useActivityLogs(e);
  const inProgress = e.status === 'in_progress';
  if (!inProgress && !a.items.length) return null;
  return (
    <View style={{ gap: 12 }}>
      {inProgress ? (
        <Box soft>
          <SubLabel>흐름 요약</SubLabel>
          {/* TODO(소윤): /flow-summary 가 생기면 회차 2개 이상일 때 요약 문장 */}
          <Text style={{ color: WIRE.ink }}>{a.flowText}</Text>
        </Box>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: WIRE.ink }}>회차 기록 {a.items.length}</Text>
        {inProgress ? (
          <View style={{ flexDirection: 'row' }}>
            <WireButton title="+ 오늘 기록" kind="secondary" onPress={() => router.push({ pathname: '/experience/[id]/log/new', params: { id: e.id } } as unknown as Href)} />
          </View>
        ) : null}
      </View>
      {a.logs.isPending ? <Text>불러오는 중…</Text> : null}
      {a.logs.isError ? <Hint>회차 기록을 못 불러왔어요</Hint> : null}
      {a.items.map(({ log, title }) => (
        // TODO(ROUTING): 회차 수정 주소가 없음 (REC-09a "값이 채워진 상태로 열기") — 정해지면 눌러서 수정
        <Box key={log.id}>
          <Text style={{ fontSize: 13, color: WIRE.sub }}>{title}</Text>
          {log.oneLiner ? <Text style={{ color: WIRE.ink }}>{log.oneLiner}</Text> : null}
          <TagBar tags={[...log.situationChips, ...log.emotionChips]} />
        </Box>
      ))}
      {inProgress ? (
        <>
          {/* REC-09-④ */}
          <ReminderPrompt experienceId={e.id} onEdit={() => router.push({ pathname: '/settings/reminder/[experienceId]', params: { experienceId: e.id } } as unknown as Href)} />
          {a.endOpen ? (
            <Box>
              <Text style={{ fontWeight: '600', color: WIRE.ink }}>이 활동을 끝으로 바꿀까요?</Text>
              <Field value={a.endMonth.replace('-', '.')} onChangeText={a.setEndMonth} placeholder="끝난 달 (2026.12)" keyboardType="numbers-and-punctuation" />
              {a.endError ? <Hint>{a.endError}</Hint> : null}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <WireButton title="취소" kind="secondary" onPress={() => a.setEndOpen(false)} />
                <WireButton title={a.ending ? '바꾸는 중…' : '끝으로 바꾸기'} disabled={a.ending} onPress={a.end} />
              </View>
            </Box>
          ) : (
            <WireButton title="이 활동을 끝으로 바꾸기" kind="secondary" onPress={() => a.setEndOpen(true)} />
          )}
        </>
      ) : null}
    </View>
  );
}
