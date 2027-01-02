// /archive — 내 경험 view (ARC-01 내 경험 · ARC-02 담은 질문 · ARC-03 도움이 된 경험). 로직은 useArchive·useExperienceMenu — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { router, useIsFocused, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BottomSheet, Button, ButtonRow, Chip, ChipGroup, ExperienceCard, Gutter, Header, ListRow, QuestionCard, Result, Screen, ScreenScroll, SegmentedControl, SheetRow, Stack, TextButton, Txt, ViewToggle } from '@/components';
import { errorText } from '@/api';
import { HelpedCards } from '@/features/cards/screens/HelpedCards';
import { AlreadyDoneSheet, ExperiencePickerSheet, periodOf } from '@/features/explore/parts';
import { questionMemo } from '@/features/explore/memo';
import { useUpdateQuestion } from '@/features/question/hooks';
import { startRecordForQuestion } from '@/features/record/startForQuestion';
import type { MyExperience, MyQuestion } from '@/models';
import { primitive } from '@/theme';
import { BLOCKS_SUPPORTED } from '@/three/lite';

import { LazyBlockView } from '../blocks/lazyBlockView';
import { useArchive, type SavedFilter } from '../useArchive';
import { useExperienceMenu } from '../useExperienceMenu';
import { useBlocks3d } from '../useBlocks3d';
import { DRAFT_BLOCK_ID, useTower } from '../useTower';

import { ExperienceBadges } from './ExperienceBadges';

type ArchiveView = 'block' | 'list'; // ROUTING 4.2 의 ?view=

export function ArchiveScreen() {
  const a = useArchive();
  const b3d = useBlocks3d();
  // ARC-① 3D ↔ 리스트 (ROUTING 4.2 ?view=). 3D 를 못 띄우는 기기(GL 실패·시간 초과)는 리스트 (12/29)
  const params = useLocalSearchParams<{ view?: string }>();
  const view: ArchiveView = b3d.available && params.view !== 'list' ? 'block' : 'list';
  const showBlocks = view === 'block' && a.section === 'experiences' && a.list.isSuccess;
  return (
    <Screen edges={['top']}>
      {showBlocks ? <BlocksPart key={b3d.mountKey} a={a} b3d={b3d} /> : null}
      <Header
        type="home"
        title="내 경험"
        right={
          <Stack row gap={4}>
            <TextButton label="내 분석" onPress={a.openAnalysis} />
            <TextButton label="+ 기록" onPress={a.newRecord} />
          </Stack>
        }
      />
      {/* ARC-① 영역 셋 (도움이 된 경험 = ARC-03, 01/02) */}
      <Gutter gap={3}>
        <SegmentedControl
          items={[
            { key: 'experiences', label: `내 경험 ${a.total}` },
            { key: 'questions', label: `담은 질문 ${a.keptCount}` },
            { key: 'helpful', label: '도움이 된 경험' },
          ]}
          selected={a.section}
          onChange={a.setSection}
        />
        {b3d.available && a.section === 'experiences' ? (
          <Stack row justify="flex-end">
            <ViewToggle value={view === 'block' ? '3d' : 'list'} onChange={(next) => router.setParams({ view: next === '3d' ? 'block' : 'list' })} />
          </Stack>
        ) : null}
      </Gutter>
      {BLOCKS_SUPPORTED && b3d.failureText && a.section === 'experiences' ? (
        <Gutter>
          <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{b3d.failureText} — 리스트로 보여드려요</Txt>
          {__DEV__ ? <TextButton label="개발용 · 3D 다시 시도" onPress={b3d.retry} /> : null}
        </Gutter>
      ) : null}
      {showBlocks ? null : (
        // 영역마다 스크롤을 새로 — 목록을 내린 채 '담은 질문'으로 바꾸면 빈 화면처럼 보이던 문제 (12/31)
        <ScreenScroll key={a.section} gap={4}>
          {a.section === 'experiences' ? <ExperiencesPart a={a} /> : a.section === 'questions' ? <SavedPart a={a} /> : <HelpedCards />}
        </ScreenScroll>
      )}
    </Screen>
  );
}

type A = ReturnType<typeof useArchive>;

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
        <View style={{ position: 'absolute', left: primitive.spacing[2], bottom: primitive.spacing[2], right: primitive.spacing[2] }} pointerEvents="box-none">
          {b3d.hud ? <Txt variant="detailM" color={b3d.hud.over ? 'error' : 'primary'}>{b3d.hud.text}</Txt> : null}
          <TextButton label="개발용 · GL 실패 흉내" onPress={b3d.simulateFailure} />
        </View>
      ) : null}
      {/* 탑은 20개까지 (결정표 11-2) — 나머지는 리스트에서 */}
      {tower.hasMore ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: primitive.spacing[4] }} pointerEvents="box-none">
          <Stack row justify="center">
            <Button size="small" label="경험 더보기" onPress={() => router.setParams({ view: 'list' })} />
          </Stack>
        </View>
      ) : null}
      <MenuSheet e={menuFor} items={menuFor ? menu.itemsFor(menuFor) : []} onClose={() => setMenuFor(null)} />
    </>
  );
}

function ExperiencesPart({ a }: { a: A }) {
  const [menuFor, setMenuFor] = useState<MyExperience | null>(null);
  const menu = useExperienceMenu(() => setMenuFor(null));
  if (a.list.isPending) return <Txt>불러오는 중…</Txt>;
  if (a.list.isError)
    return (
      <Stack gap={2}>
        <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">내 경험을 못 불러왔어요 ({errorText(a.list.error)})</Txt>
        <ButtonRow secondary={{ label: '다시 불러오기', onPress: () => void a.list.refetch() }} />
      </Stack>
    );
  return (
    <>
      {/* ARC-② 정렬 */}
      <ChipGroup>
        <Chip label="최신 기록순" selected={a.sort === 'recent'} onPress={() => a.setSort('recent')} />
        <Chip label="장르별" selected={a.sort === 'genre'} onPress={() => a.setSort('genre')} />
      </ChipGroup>
      {/* ARC-③ 작성 중 (폰 임시저장). TODO(기획): 명세 30일 보관(POL-02) vs 지금 7일(CLAUDE.md 6장) */}
      {a.draftName ? (
        <ExperienceCard title={a.draftName} draftStatus="작성 중이에요 · 이어서 쓰기" accessibilityLabel={`${a.draftName} 이어서 쓰기`} onPress={a.resumeDraft} />
      ) : null}
      {!a.experiences.length && !a.draftName ? (
        <Result title="아직 기록이 없어요" action={{ label: '기록하러 가기', onPress: a.newRecord }} />
      ) : null}
      {/* ARC-④ 고정 */}
      {a.pinned.length ? <Txt variant="detailB" color="secondary">고정</Txt> : null}
      {a.pinned.map((e) => (
        <MyExperienceCard key={e.id} e={e} count={a.questionCount.get(e.id) ?? 0} a={a} onMenu={() => setMenuFor(e)} />
      ))}
      {a.groups.map((g) => (
        <Stack gap={3} key={g.title ?? 'all'}>
          <Txt variant="detailB" color="secondary">{g.title ?? '전체'}</Txt>
          {g.items.map((e) => (
            <MyExperienceCard key={e.id} e={e} count={a.questionCount.get(e.id) ?? 0} a={a} onMenu={() => setMenuFor(e)} />
          ))}
        </Stack>
      ))}
      {a.list.hasNextPage ? <TextButton label={a.list.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void a.list.fetchNextPage()} /> : null}
      {menu.errorText ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{menu.errorText}</Txt> : null}
      <MenuSheet e={menuFor} items={menuFor ? menu.itemsFor(menuFor) : []} onClose={() => setMenuFor(null)} />
    </>
  );
}

// ARC-⑤ 경험 카드: 제목·기간·역할, 상태·공개 범위·분야 태그, "이 경험에서 나온 질문 N ›". 누르면 경험 상세
function MyExperienceCard({ e, count, a, onMenu }: { e: MyExperience; count: number; a: A; onMenu: () => void }) {
  return (
    <ExperienceCard
      title={e.activityName}
      accessibilityLabel={e.activityName}
      status={[periodOf(e), e.role].join(' · ')}
      badges={<ExperienceBadges e={e} />}
      onPress={() => a.openExperience(e.id)}
      onMenu={onMenu}
      link={{ label: `이 경험에서 나온 질문 ${count}`, onPress: () => a.openQuestions(e.id) }}
    />
  );
}

// ARC-⑥ ⋯ 메뉴 (보관소·경험 상세 같이)
export function MenuSheet({ e, items, onClose }: { e: MyExperience | null; items: { key: string; label: string; onPress: () => void; danger?: boolean }[]; onClose: () => void }) {
  if (!e) return null;
  return (
    <BottomSheet visible onClose={onClose} title={e.activityName}>
      {items.map((it) => (
        <SheetRow
          key={it.key}
          label={it.label}
          danger={it.danger}
          onPress={() => {
            if (it.key !== 'delete') onClose();
            it.onPress();
          }}
        />
      ))}
    </BottomSheet>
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
  if (q.isError) return <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">담은 활동을 못 불러왔어요 ({errorText(q.error)})</Txt>;
  if (!q.data.length) return null;
  return (
    <Stack gap={2}>
      <Txt variant="detailB" color="secondary">담은 활동 {q.data.length}</Txt>
      {q.data.map((act) => (
        <ListRow
          key={act.id}
          title={act.name}
          accessibilityLabel={act.name}
          detail={[act.organizer, act.genre, act.experienceCount != null ? `경험 ${act.experienceCount}개` : null, act.notify ? '새 경험 알림 받음' : null].filter(Boolean).join(' · ')}
          onPress={() => a.openActivity(act.id)}
        />
      ))}
    </Stack>
  );
}

function SavedPart({ a }: { a: A }) {
  const [doneFor, setDoneFor] = useState<MyQuestion | null>(null);
  const [picker, setPicker] = useState(false);
  const [pickId, setPickId] = useState<string | null>(null);
  const update = useUpdateQuestion();
  if (a.questions.isPending) return <Txt>불러오는 중…</Txt>;
  if (a.questions.isError) return <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">담은 질문을 못 불러왔어요 ({errorText(a.questions.error)})</Txt>;
  return (
    <>
      <SavedActivitiesPart a={a} />
      <ChipGroup>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={a.savedFilter === f.key} onPress={() => a.setSavedFilter(f.key)} />
        ))}
      </ChipGroup>
      {!a.questionGroups.length ? <Txt variant="detailM" color="secondary">담은 질문이 없어요. 탐색에서 ☆ 담기로 모아 둘 수 있어요</Txt> : null}
      {a.questionGroups.map((g) => (
        <Stack gap={3} key={g.title}>
          <Txt variant="detailB" color="secondary">{g.title}에서</Txt>
          {g.items.map((q) => {
            const memo = questionMemo(q);
            const linked = a.linkedName(q.linkedExperienceId);
            return (
              // 별 = 담기/해제 (피그마 bookmark). 안 담은 질문은 여기에 없으므로 늘 해제
              <Stack gap={2} key={q.id}>
                <QuestionCard
                  type={linked ? 'done' : q.type === 'imagine' ? 'imagine' : 'try_next'}
                  text={q.text}
                  linkedTitle={linked}
                  memo={memo.note || null}
                  saved={q.saved}
                  onToggleSaved={q.saved ? () => (update.isPending ? undefined : update.mutate({ id: q.id, patch: { saved: false } })) : undefined}
                />
                {memo.tried ? <Txt variant="detailM" color="secondary">해봤어요 답 · {memo.tried}</Txt> : null}
                {!linked ? (
                  <ButtonRow
                    secondary={q.type === 'try_next' ? { label: '해봤어요', onPress: () => setDoneFor(q) } : undefined}
                    primary={{ label: '관련 경험 보기', onPress: () => a.openRelated(q.id) }}
                  />
                ) : null}
              </Stack>
            );
          })}
        </Stack>
      ))}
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
