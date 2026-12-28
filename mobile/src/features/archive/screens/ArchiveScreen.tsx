// /archive — 내 경험 view (ARC-01 내 경험 · ARC-02 담은 질문, 12/28). 로직은 useArchive·useExperienceMenu — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { AlreadyDoneSheet, ExperiencePickerSheet, periodOf } from '@/features/explore/parts';
import { splitMemo } from '@/features/explore/memo';
import { useUpdateQuestion } from '@/features/question/hooks';
import { startRecordForQuestion } from '@/features/record/startForQuestion';
import type { MyExperience, MyQuestion } from '@/models';
import { Box, Chip, ChipWrap, Hint, LinkText, Sheet, SubLabel, TypeTag, WIRE, WireButton } from '@/ui/wire';

import { useArchive, VISIBILITY_LABEL, type SavedFilter } from '../useArchive';
import { useExperienceMenu } from '../useExperienceMenu';

export function ArchiveScreen() {
  const a = useArchive();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 }}>
        <Text style={{ flex: 1, fontSize: 22, fontWeight: '700', color: WIRE.ink }}>내 경험</Text>
        <LinkText title="+ 기록" onPress={a.newRecord} />
      </View>
      {/* ARC-① 두 영역 */}
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: WIRE.line, marginHorizontal: 16 }}>
        <Tab label={`내 경험 ${a.total}`} active={a.section === 'experiences'} onPress={() => a.setSection('experiences')} />
        <Tab label={`담은 질문 ${a.keptCount}`} active={a.section === 'questions'} onPress={() => a.setSection('questions')} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        {a.section === 'experiences' ? <ExperiencesPart a={a} /> : <SavedPart a={a} />}
      </ScrollView>
    </SafeAreaView>
  );
}

type A = ReturnType<typeof useArchive>;

function Tab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: active ? 2 : 0, borderColor: WIRE.ink }}>
      <Text style={{ fontSize: 16, fontWeight: active ? '700' : '400', color: active ? WIRE.ink : WIRE.sub }}>{label}</Text>
    </Pressable>
  );
}

function ExperiencesPart({ a }: { a: A }) {
  const [menuFor, setMenuFor] = useState<MyExperience | null>(null);
  const menu = useExperienceMenu(() => setMenuFor(null));
  if (a.list.isPending) return <Text>불러오는 중…</Text>;
  if (a.list.isError)
    return (
      <View style={{ gap: 8 }}>
        <Hint>내 경험을 못 불러왔어요 ({isAppError(a.list.error) ? a.list.error.code : String(a.list.error)})</Hint>
        <WireButton title="다시 불러오기" kind="secondary" onPress={() => void a.list.refetch()} />
      </View>
    );
  return (
    <>
      {/* ARC-② 정렬 */}
      <ChipWrap>
        <Chip label="최신 기록순" selected={a.sort === 'recent'} onPress={() => a.setSort('recent')} />
        <Chip label="장르별" selected={a.sort === 'genre'} onPress={() => a.setSort('genre')} />
      </ChipWrap>
      {/* ARC-③ 작성 중 (폰 임시저장). TODO(기획): 명세 30일 보관(POL-02) vs 지금 7일(CLAUDE.md 6장) */}
      {a.draftName ? (
        <Pressable accessibilityRole="button" accessibilityLabel="이어서 쓰기" onPress={a.resumeDraft} style={{ backgroundColor: '#FFF4D6', borderRadius: 10, padding: 14, flexDirection: 'row' }}>
          <Text style={{ flex: 1, color: WIRE.ink }}>작성 중 1 · {a.draftName}</Text>
          <Text style={{ color: WIRE.sub }}>이어서 쓰기 ›</Text>
        </Pressable>
      ) : null}
      {!a.experiences.length && !a.draftName ? (
        <Box soft>
          <Text style={{ color: WIRE.ink }}>아직 기록이 없어요</Text>
          <WireButton title="기록하러 가기" onPress={a.newRecord} />
        </Box>
      ) : null}
      {/* ARC-④ 고정 */}
      {a.pinned.length ? <SubLabel>📌 고정</SubLabel> : null}
      {a.pinned.map((e) => (
        <ExperienceCard key={e.id} e={e} count={a.questionCount.get(e.id) ?? 0} a={a} onMenu={() => setMenuFor(e)} />
      ))}
      {a.groups.map((g) => (
        <View key={g.title ?? 'all'} style={{ gap: 12 }}>
          <SubLabel>{g.title ?? '전체'}</SubLabel>
          {g.items.map((e) => (
            <ExperienceCard key={e.id} e={e} count={a.questionCount.get(e.id) ?? 0} a={a} onMenu={() => setMenuFor(e)} />
          ))}
        </View>
      ))}
      {a.list.hasNextPage ? <LinkText title={a.list.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void a.list.fetchNextPage()} /> : null}
      {menu.errorText ? <Hint>{menu.errorText}</Hint> : null}
      <MenuSheet e={menuFor} items={menuFor ? menu.itemsFor(menuFor) : []} onClose={() => setMenuFor(null)} />
    </>
  );
}

// ARC-⑤ 경험 카드: 제목·기간·역할, 상태·공개 범위·분야 태그, "이 경험에서 나온 질문 N ›". 누르면 경험 상세
function ExperienceCard({ e, count, a, onMenu }: { e: MyExperience; count: number; a: A; onMenu: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={e.activityName} onPress={() => a.openExperience(e.id)} style={{ borderWidth: 1, borderColor: WIRE.line, borderRadius: 12, padding: 14, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ flex: 1, fontSize: 17, fontWeight: '700', color: WIRE.ink }}>{e.activityName}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`${e.activityName} 메뉴`} onPress={onMenu} hitSlop={12}>
          <Text style={{ fontSize: 20, color: WIRE.sub }}>⋯</Text>
        </Pressable>
      </View>
      <Text style={{ fontSize: 13, color: WIRE.sub }}>{[periodOf(e), e.role].join(' · ')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {[e.status === 'in_progress' ? '진행 중' : '끝', VISIBILITY_LABEL[e.visibility] ?? '나만 보기', e.genre].map((t) => (
          <Text key={t} style={{ backgroundColor: '#E2E2E6', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, fontSize: 13, color: WIRE.ink }}>
            {t}
          </Text>
        ))}
      </View>
      <LinkText title={`이 경험에서 나온 질문 ${count} ›`} onPress={() => a.openQuestions(e.id)} />
    </Pressable>
  );
}

// ARC-⑥ ⋯ 메뉴 (보관소·경험 상세 같이)
export function MenuSheet({ e, items, onClose }: { e: MyExperience | null; items: { key: string; label: string; onPress: () => void; danger?: boolean }[]; onClose: () => void }) {
  if (!e) return null;
  return (
    <Sheet visible onClose={onClose} title={e.activityName}>
      {items.map((it) => (
        <Pressable
          key={it.key}
          accessibilityRole="button"
          accessibilityLabel={it.label}
          onPress={() => {
            if (it.key !== 'delete') onClose();
            it.onPress();
          }}
          style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: WIRE.soft }}>
          <Text style={{ fontSize: 16, color: it.danger ? '#B3261E' : WIRE.ink }}>{it.label}</Text>
        </Pressable>
      ))}
    </Sheet>
  );
}

const FILTERS: { key: SavedFilter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'try_next', label: '해볼 것' },
  { key: 'imagine', label: '상상해보기' },
  { key: 'done', label: '해봤어요' },
];

// ARC-02 담은 질문
function SavedPart({ a }: { a: A }) {
  const [doneFor, setDoneFor] = useState<MyQuestion | null>(null);
  const [picker, setPicker] = useState(false);
  const [pickId, setPickId] = useState<string | null>(null);
  const update = useUpdateQuestion();
  if (a.questions.isPending) return <Text>불러오는 중…</Text>;
  if (a.questions.isError) return <Hint>담은 질문을 못 불러왔어요 ({isAppError(a.questions.error) ? a.questions.error.code : ''})</Hint>;
  return (
    <>
      <ChipWrap>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={a.savedFilter === f.key} onPress={() => a.setSavedFilter(f.key)} />
        ))}
      </ChipWrap>
      {!a.questionGroups.length ? <Hint>담은 질문이 없어요. 탐색에서 ☆ 담기로 모아 둘 수 있어요</Hint> : null}
      {a.questionGroups.map((g) => (
        <View key={g.title} style={{ gap: 10 }}>
          <SubLabel>{g.title}에서</SubLabel>
          {g.items.map((q) => {
            const memo = splitMemo(q.memo);
            const linked = a.linkedName(q.linkedExperienceId);
            return (
              <Box key={q.id} soft={!!linked}>
                <TypeTag label={linked ? '해봤어요 ✓' : q.type === 'imagine' ? '상상해보기' : '해볼 것'} />
                <Text style={{ fontSize: 16, color: linked ? WIRE.sub : WIRE.ink }}>{q.text}</Text>
                {linked ? <Text style={{ fontSize: 13, color: WIRE.sub }}>연결된 기록 · {linked}</Text> : null}
                {memo.note ? <Text style={{ fontSize: 13, color: WIRE.sub }}>메모 · “{memo.note}”</Text> : null}
                {memo.tried ? <Text style={{ fontSize: 13, color: WIRE.sub }}>해봤어요 답 · {memo.tried}</Text> : null}
                {!linked ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <WireButton title="관련 경험 보기" onPress={() => a.openRelated(q.id)} />
                    {q.type === 'try_next' ? <WireButton title="해봤어요" kind="secondary" onPress={() => setDoneFor(q)} /> : null}
                  </View>
                ) : null}
                {q.saved ? <LinkText title="담기 해제" disabled={update.isPending} onPress={() => update.mutate({ id: q.id, patch: { saved: false } })} /> : null}
              </Box>
            );
          })}
        </View>
      ))}
      <Text style={{ fontSize: 13, color: WIRE.sub }}>담기 해제는 카드를 왼쪽으로 밀거나 ⋯ 메뉴에서 (방식은 디자인에서)</Text>
      <AlreadyDoneSheet
        key={doneFor?.id ?? 'none'}
        question={doneFor}
        experiences={pickId ? [...a.experiences.filter((e) => e.id === pickId), ...a.experiences.filter((e) => e.id !== pickId)] : a.experiences}
        onClose={() => {
          setDoneFor(null);
          setPickId(null);
        }}
        onNewRecord={(q) => void startRecordForQuestion(q)}
        onMoreRecords={() => setPicker(true)}
      />
      <ExperiencePickerSheet
        visible={picker}
        onClose={() => setPicker(false)}
        experiences={a.experiences}
        currentId={pickId}
        onPick={(e) => {
          setPickId(e.id);
          setPicker(false);
        }}
        hasMore={!!a.list.hasNextPage}
        onMore={() => void a.list.fetchNextPage()}
      />
    </>
  );
}
