// /explore — 탐색 view (지은님 프로토타입 EXP-01·01a·01b·01c·01e, 12/27 와이어프레임). 로직은 useExplore.ts (12/29 로직·모양 분리)
// 내 경험 하나 → 그 경험의 질문(해볼 것·상상해보기) → 질문마다 관련 경험 1개 미리보기. 더 적어보기는 탐색에서 빼고 홈에서 (12/10)
// 데이터: 질문·담기·메모·해봤어요는 Supabase 직접(Claude 안 부름) · 관련 경험은 POST /related (서버가 LLM 재정렬 → 💰, 지금은 늘 mock)
import { useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { View, type ScrollViewInstance } from 'react-native';

import { BottomSheet, Button, ButtonRow, Chip, ChipGroup, Gutter, Header, QuestionCard, Result, Screen, ScreenScroll, SegmentedControl, Stack, Surface, TextArea, TextButton, Txt } from '@/components';
import { isAppError } from '@/api';
import { QUESTION_SAVE_MAX } from '@/constants/limits';
import { ExploreStub } from '@/features/cards/screens/CardStubs';
import { QUESTION_STATE_TEXT } from '@/features/question/state';
import type { MyExperience, MyQuestion } from '@/models';

import { AlreadyDoneSheet, ExperiencePickerSheet, NoRelated, RelatedCardBox, RelatedLoadState } from './parts';
import { useExperienceQuestionsView, useQuestionCard, useQuestionsExplore, useSavedSheet, type Filter } from './useExplore';

export function ExploreScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  // ROUTING 4장 ?mode=cards (공개 카드 목록)는 프로토타입에 없어 예전 뼈대 그대로 — 개발 빌드에서만. 배포 빌드는 그냥 탐색 (01/02)
  if (__DEV__ && mode === 'cards') return <ExploreStub />;
  return <QuestionsExplore />;
}

function QuestionsExplore() {
  const scroll = useRef<ScrollViewInstance>(null);
  const a = useQuestionsExplore(scroll);
  const { list, current } = a;
  return (
    <Screen edges={['top']}>
      <Header type="home" title="탐색" />
      {/* EXP-03-① 내 질문에서 / 찾아보기 — 찾아보기는 별도 주소 /search (ROUTING R-7) */}
      <Gutter>
        <SegmentedControl
          items={[
            { key: 'questions', label: '내 질문에서' },
            { key: 'search', label: '찾아보기' },
          ]}
          selected="questions"
          onChange={(key) => (key === 'search' ? a.openSearch() : undefined)}
        />
      </Gutter>
      <ScreenScroll gap={4} scrollRef={scroll}>
        {list.isPending ? (
          <Txt>불러오는 중…</Txt>
        ) : list.isError ? (
          <>
            <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">내 경험을 못 불러왔어요 ({isAppError(list.error) ? list.error.code : String(list.error)})</Txt>
            <TextButton label="다시 시도" onPress={() => void list.refetch()} />
          </>
        ) : !current ? (
          // 기록 0개 (EXP-01-①)
          <Result title="기록을 남기면 질문이 생겨요" action={{ label: '기록하러 가기', onPress: a.openRecord }} />
        ) : (
          <>
            <Button variant="clear" size="medium" rightIcon="chevron-down" label={`「${current.activityName}」에서 나온 질문`} onPress={a.openPicker} />
            <ExperienceQuestions
              experience={current}
              filter={a.filter}
              setFilter={a.setFilter}
              onSaved={a.onSaved}
              onAlreadyDone={a.onAlreadyDone}
              onLayoutQuestion={a.onLayoutQuestion}
            />
          </>
        )}
      </ScreenScroll>

      <ExperiencePickerSheet
        visible={a.picker !== null}
        onClose={a.closePicker}
        experiences={a.experiences}
        currentId={a.pickerCurrentId}
        onPick={a.pick}
        hasMore={!!list.hasNextPage}
        onMore={() => void list.fetchNextPage()}
      />
      <SavedSheet question={a.savedSheet} onClose={a.closeSaved} onShowRelated={a.showRelated} />
      <AlreadyDoneSheet
        key={a.doneFor?.id ?? 'none'}
        question={a.doneFor}
        experiences={a.linkExperiences}
        onClose={a.closeDone}
        onNewRecord={a.newRecordFor}
        onMoreRecords={a.moreRecords}
      />
    </Screen>
  );
}

function ExperienceQuestions({
  experience,
  filter,
  setFilter,
  onSaved,
  onAlreadyDone,
  onLayoutQuestion,
}: {
  experience: MyExperience;
  filter: Filter;
  setFilter: (f: Filter) => void;
  onSaved: (q: MyQuestion) => void;
  onAlreadyDone: (q: MyQuestion) => void;
  onLayoutQuestion: (id: string, y: number) => void;
}) {
  const v = useExperienceQuestionsView(experience.id, filter);
  const { query, state, questions, shown } = v;
  if (query.isPending) return <Txt>질문 불러오는 중…</Txt>;
  if (query.isError)
    return (
      <>
        <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">질문을 못 불러왔어요 ({v.errorCode})</Txt>
        <TextButton label="다시 시도" onPress={() => void query.refetch()} />
      </>
    );
  return (
    <Stack gap={6}>
      {state && state.kind !== 'done' ? (
        <Surface tone="blue">
          <Txt>{QUESTION_STATE_TEXT[state.kind]}</Txt>
          <TextButton label="질문 상태 자세히" showChevron onPress={v.openQuestionState} />
        </Surface>
      ) : null}
      {questions.length ? (
        <ChipGroup>
          <Chip label={`전체 ${questions.length}`} selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="해볼 것" selected={filter === 'try_next'} onPress={() => setFilter('try_next')} />
          <Chip label="상상해보기" selected={filter === 'imagine'} onPress={() => setFilter('imagine')} />
        </ChipGroup>
      ) : state?.kind === 'done' ? (
        <Txt variant="detailM" color="secondary">이 기록에서 나온 해볼 것·상상해보기 질문이 없어요</Txt>
      ) : null}
      {shown.map((q) => (
        <View key={q.id} onLayout={(e) => onLayoutQuestion(q.id, e.nativeEvent.layout.y)}>
          <QuestionBlock question={q} onSaved={onSaved} onAlreadyDone={onAlreadyDone} />
        </View>
      ))}
    </Stack>
  );
}

// 질문 카드 (EXP-01-③·④·⑤): 질문 카드(별 = 담기)·액션(출처는 안 보임) + 관련 경험 1개 + 관련 경험 더보기
function QuestionBlock({ question, onSaved, onAlreadyDone }: { question: MyQuestion; onSaved: (q: MyQuestion) => void; onAlreadyDone: (q: MyQuestion) => void }) {
  const c = useQuestionCard(question, onSaved);
  const type = question.type === 'imagine' ? 'imagine' : 'try_next';
  // 관련 경험 없음 (EXP-01c): 질문만 보이고 아래에 빈 상태 (담기는 그 안의 '담아두기')
  if (c.empty)
    return (
      <Stack gap={2}>
        <QuestionCard type={type} text={question.text} />
        <NoRelated question={question} />
      </Stack>
    );
  return (
    <Stack gap={2}>
      <QuestionCard type={type} text={question.text} memo={c.memoParts.note || null} saved={question.saved} onToggleSaved={() => (c.busy ? undefined : c.toggleSave())} />
      <ChipGroup>
        {question.type === 'try_next' ? (
          <Chip label={question.linkedExperienceId ? '해봤어요' : '이미 해봤어요'} selected={!!question.linkedExperienceId} onPress={() => onAlreadyDone(question)} />
        ) : (
          <Chip label={c.memoParts.note ? '메모' : '메모하기'} selected={!!c.memoParts.note} onPress={c.toggleMemo} />
        )}
      </ChipGroup>
      {c.memoParts.tried ? <Txt variant="detailM" color="secondary">해봤어요 답 · {c.memoParts.tried}</Txt> : null}
      {c.memoOpen ? (
        <Stack gap={2}>
          <TextArea value={c.memo} onChangeText={c.setMemo} placeholder="떠오른 생각을 적어 두세요" accessibilityLabel="메모" />
          <ButtonRow primary={{ label: '메모 저장', disabled: c.busy, onPress: c.saveMemo }} />
        </Stack>
      ) : null}
      {c.errorText ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{c.errorText}</Txt> : null}
      <RelatedLoadState pending={c.related.isPending} error={c.related.isError ? c.related.error : null} onRetry={() => void c.related.refetch()} />
      {c.top ? <RelatedCardBox card={c.top.card} questionId={question.id} /> : null}
      <TextButton label="관련 경험 더보기" showChevron onPress={c.openRelated} />
    </Stack>
  );
}

// 담기 완료 (EXP-01a): "다음에 해볼 것에 담았어요" + 담은 질문 수 + 5초 실행 취소
function SavedSheet({ question, onClose, onShowRelated }: { question: MyQuestion | null; onClose: () => void; onShowRelated: (q: MyQuestion) => void }) {
  const sh = useSavedSheet(question, onClose);
  if (!question) return null;
  return (
    <BottomSheet visible onClose={onClose} title="다음에 해볼 것에 담았어요">
      <QuestionCard type={question.type === 'imagine' ? 'imagine' : 'try_next'} text={question.text} />
      <Txt color="secondary">
        담은 질문 {sh.count ?? '…'}개 / {QUESTION_SAVE_MAX}개
      </Txt>
      {sh.canUndo ? <TextButton label="실행 취소" onPress={sh.undo} /> : null}
      <ButtonRow secondary={{ label: '닫기', onPress: onClose }} primary={{ label: '관련 경험 보기', onPress: () => onShowRelated(question) }} />
    </BottomSheet>
  );
}

