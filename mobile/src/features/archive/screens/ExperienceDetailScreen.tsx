// /experience/[id] — 내 경험 상세 view (12/28). 기록 내용 전부 + 할 수 있는 것(⋯ 메뉴와 같음). 로직: useMyExperience·useExperienceMenu
// 회차 목록·흐름 요약(REC-09)은 T5c·서버 뒤
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { CONDITION_KEYS, CONDITION_LABELS } from '@/constants/choices';
import { periodOf } from '@/features/explore/parts';
import type { MyExperience } from '@/models';
import { Box, Hint, LinkText, ScreenHeader, SubLabel, TagBar, WIRE, WireButton } from '@/ui/wire';

import { useAllMyQuestions, useMyExperience } from '../hooks';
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
          <Hint>{isAppError(q.error) && q.error.code === 'NOT_FOUND' ? '볼 수 없는 기록이에요 (지워졌거나 내 기록이 아니에요)' : `기록을 못 불러왔어요 (${isAppError(q.error) ? q.error.code : ''})`}</Hint>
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
        {e.status === 'in_progress' ? <LinkText title="추가 기록 (회차) ›" onPress={() => act('log')} /> : null}
        <LinkText title="내보내기 ›" onPress={() => act('export')} />
      </View>
      {/* TODO(T5c·소윤): 진행 중이면 회차 목록·흐름 요약(REC-09) */}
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
