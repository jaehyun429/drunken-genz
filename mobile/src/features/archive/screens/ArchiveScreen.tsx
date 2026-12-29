// /archive — 내 경험 view (ARC-01 내 경험 · ARC-02 담은 질문, 12/28). 로직은 useArchive·useExperienceMenu — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { router, useIsFocused, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { AlreadyDoneSheet, ExperiencePickerSheet, periodOf } from '@/features/explore/parts';
import { questionMemo } from '@/features/explore/memo';
import { useUpdateQuestion } from '@/features/question/hooks';
import { startRecordForQuestion } from '@/features/record/startForQuestion';
import type { MyExperience, MyQuestion } from '@/models';
import { BLOCKS_SUPPORTED } from '@/three/lite';
import { Box, Chip, ChipWrap, Hint, LinkText, Sheet, SubLabel, TypeTag, WIRE, WireButton } from '@/ui/wire';

import { LazyBlockView } from '../blocks/lazyBlockView';
import { ViewToggle, type ArchiveView } from '../blocks/ViewToggle';
import { useArchive, VISIBILITY_LABEL, type SavedFilter } from '../useArchive';
import { useExperienceMenu } from '../useExperienceMenu';
import { useBlocks3d } from '../useBlocks3d';
import { DRAFT_BLOCK_ID, useTower } from '../useTower';

export function ArchiveScreen() {
  const a = useArchive();
  const b3d = useBlocks3d();
  // ARC-① 3D ↔ 리스트 (ROUTING 4.2 ?view=). 3D 를 못 띄우는 기기(GL 실패·시간 초과)는 리스트 (12/29)
  const params = useLocalSearchParams<{ view?: string }>();
  const view: ArchiveView = b3d.available && params.view !== 'list' ? 'block' : 'list';
  const showBlocks = view === 'block' && a.section === 'experiences' && a.list.isSuccess;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top']}>
      {showBlocks ? <BlocksPart key={b3d.mountKey} a={a} b3d={b3d} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 }}>
        <Text style={{ flex: 1, fontSize: 22, fontWeight: '700', color: WIRE.ink }}>내 경험</Text>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <LinkText title="내 분석" onPress={a.openAnalysis} />
          <LinkText title="+ 기록" onPress={a.newRecord} />
        </View>
      </View>
      {/* ARC-① 두 영역 */}
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: WIRE.line, marginHorizontal: 16 }}>
        <Tab label={`내 경험 ${a.total}`} active={a.section === 'experiences'} onPress={() => a.setSection('experiences')} />
        <Tab label={`담은 질문 ${a.keptCount}`} active={a.section === 'questions'} onPress={() => a.setSection('questions')} />
      </View>
      {b3d.available && a.section === 'experiences' ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 12, alignItems: 'flex-end' }}>
          <ViewToggle view={view} onChange={(next) => router.setParams({ view: next })} />
        </View>
      ) : null}
      {BLOCKS_SUPPORTED && b3d.failureText && a.section === 'experiences' ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          <Hint>{b3d.failureText} — 리스트로 보여드려요</Hint>
          {__DEV__ ? <LinkText title="개발용 · 3D 다시 시도" onPress={b3d.retry} /> : null}
        </View>
      ) : null}
      {showBlocks ? null : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
          {a.section === 'experiences' ? <ExperiencesPart a={a} /> : <SavedPart a={a} />}
        </ScrollView>
      )}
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


// ARC-01 3D 뷰. 화면 전체 뒤에 깔리고 머리말·탭은 그 위에 얹힌다
function BlocksPart({ a, b3d }: { a: A; b3d: ReturnType<typeof useBlocks3d> }) {
  const focused = useIsFocused();
  const [menuFor, setMenuFor] = useState<MyExperience | null>(null);
  const menu = useExperienceMenu(() => setMenuFor(null));
  const tower = useTower({ experiences: a.experiences, draftName: a.draftName });
  // 임시저장은 기록 화면으로, 저장된 진행 중 경험은 수정 화면으로 (⋯ 메뉴의 "수정"과 같은 주소)
  const continueWriting = (id: string) =>
    id === DRAFT_BLOCK_ID ? a.resumeDraft() : router.push({ pathname: '/record/activity', params: { editId: id } } as unknown as Href);
  return (
    <>
      <LazyBlockView
        items={tower.items}
        active={focused}
        onOpen={a.openExperience}
        onContinue={continueWriting}
        onMenu={(id) => void tower.experienceFor(id).then(setMenuFor)}
        onStats={b3d.onStats}
        onUnavailable={b3d.onUnavailable}
      />
      {__DEV__ ? (
        <View style={{ position: 'absolute', left: 8, bottom: 8, right: 8, gap: 4 }} pointerEvents="box-none">
          {b3d.hud ? <Text style={{ fontSize: 11, color: b3d.hud.over ? '#B00020' : '#333', backgroundColor: 'rgba(255,255,255,0.7)', alignSelf: 'flex-start', paddingHorizontal: 4 }}>{b3d.hud.text}</Text> : null}
          <LinkText title="개발용 · GL 실패 흉내" onPress={b3d.simulateFailure} />
        </View>
      ) : null}
      <MenuSheet e={menuFor} items={menuFor ? menu.itemsFor(menuFor) : []} onClose={() => setMenuFor(null)} />
    </>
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
// 카드 몸통·⋯·질문 링크는 형제로 둔다 (Pressable 안에 Pressable 이면 웹에서 button 안 button 경고)
function ExperienceCard({ e, count, a, onMenu }: { e: MyExperience; count: number; a: A; onMenu: () => void }) {
  return (
    <View style={{ borderWidth: 1, borderColor: WIRE.line, borderRadius: 12, padding: 14, gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={e.activityName} onPress={() => a.openExperience(e.id)} style={{ gap: 8, paddingRight: 28 }}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: WIRE.ink }}>{e.activityName}</Text>
        <Text style={{ fontSize: 13, color: WIRE.sub }}>{[periodOf(e), e.role].join(' · ')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {[e.status === 'in_progress' ? '진행 중' : '끝', VISIBILITY_LABEL[e.visibility] ?? '나만 보기', e.genre].map((t) => (
            <Text key={t} style={{ backgroundColor: '#E2E2E6', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, fontSize: 13, color: WIRE.ink }}>
              {t}
            </Text>
          ))}
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${e.activityName} 메뉴`} onPress={onMenu} hitSlop={12} style={{ position: 'absolute', top: 12, right: 14 }}>
        <Text style={{ fontSize: 20, color: WIRE.sub }}>⋯</Text>
      </Pressable>
      <LinkText title={`이 경험에서 나온 질문 ${count} ›`} onPress={() => a.openQuestions(e.id)} />
    </View>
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
// 담은 활동 (N8). 주소를 늘리지 않으려고 '담은 질문' 영역 위에 묶음으로 (따로 탭이면 ROUTING ?section= 부터)
function SavedActivitiesPart({ a }: { a: A }) {
  const q = a.savedActivities;
  if (q.isPending) return null;
  if (q.isError) return <Hint>담은 활동을 못 불러왔어요 ({isAppError(q.error) ? q.error.code : ''})</Hint>;
  if (!q.data.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <SubLabel>담은 활동 {q.data.length}</SubLabel>
      {q.data.map((act) => (
        <Pressable key={act.id} accessibilityRole="button" onPress={() => a.openActivity(act.id)} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: WIRE.line }}>
          <Text style={{ color: WIRE.ink }}>{act.name} ›</Text>
          <Text style={{ fontSize: 12, color: WIRE.sub }}>
            {[act.organizer, act.genre, act.experienceCount != null ? `경험 ${act.experienceCount}개` : null, act.notify ? '새 경험 알림 받음' : null].filter(Boolean).join(' · ')}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function SavedPart({ a }: { a: A }) {
  const [doneFor, setDoneFor] = useState<MyQuestion | null>(null);
  const [picker, setPicker] = useState(false);
  const [pickId, setPickId] = useState<string | null>(null);
  const update = useUpdateQuestion();
  if (a.questions.isPending) return <Text>불러오는 중…</Text>;
  if (a.questions.isError) return <Hint>담은 질문을 못 불러왔어요 ({isAppError(a.questions.error) ? a.questions.error.code : ''})</Hint>;
  return (
    <>
      <SavedActivitiesPart a={a} />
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
            const memo = questionMemo(q);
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
