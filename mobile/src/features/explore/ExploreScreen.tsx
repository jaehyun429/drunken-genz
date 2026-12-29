// /explore — 탐색 view (지은님 프로토타입 EXP-01·01a·01b·01c·01e, 12/27 와이어프레임). 로직은 useExplore.ts (12/29 로직·모양 분리)
// 내 경험 하나 → 그 경험의 질문(해볼 것·상상해보기) → 질문마다 관련 경험 1개 미리보기. 더 적어보기는 탐색에서 빼고 홈에서 (12/10)
// 데이터: 질문·담기·메모·해봤어요는 Supabase 직접(Claude 안 부름) · 관련 경험은 POST /related (서버가 LLM 재정렬 → 💰, 지금은 늘 mock)
import { useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { QUESTION_SAVE_MAX } from '@/constants/limits';
import { ExploreStub } from '@/features/cards/screens/CardStubs';
import { QUESTION_STATE_TEXT } from '@/features/question/state';
import type { MyExperience, MyQuestion } from '@/models';
import { Box, Chip, ChipWrap, Field, Hint, LinkText, ScreenHeader, Sheet, TypeTag, WIRE, WireButton } from '@/ui/wire';

import { AlreadyDoneSheet, ExperiencePickerSheet, NoRelated, RelatedCardBox, RelatedLoadState } from './parts';
import { useExperienceQuestionsView, useQuestionCard, useQuestionsExplore, useSavedSheet, type Filter } from './useExplore';

export function ExploreScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  // ROUTING 4장 ?mode=cards (공개 카드 목록)는 프로토타입에 없어 예전 뼈대 그대로 둠
  if (mode === 'cards') return <ExploreStub />;
  return <QuestionsExplore />;
}

function QuestionsExplore() {
  const scroll = useRef<ScrollViewInstance>(null);
  const a = useQuestionsExplore(scroll);
  const { list, current } = a;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top']}>
      <ScreenHeader title="탐색" />
      {/* EXP-03-① 내 질문에서 / 찾아보기 — 찾아보기는 별도 주소 /search (ROUTING R-7) */}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16 }}>
        <Chip label="내 질문에서" selected onPress={() => undefined} />
        <Chip label="찾아보기" onPress={a.openSearch} />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {list.isPending ? (
          <Text>불러오는 중…</Text>
        ) : list.isError ? (
          <>
            <Hint>내 경험을 못 불러왔어요 ({isAppError(list.error) ? list.error.code : String(list.error)})</Hint>
            <LinkText title="다시 시도" onPress={() => void list.refetch()} />
          </>
        ) : !current ? (
          // 기록 0개 (EXP-01-①)
          <Box soft>
            <Text style={{ fontSize: 17, fontWeight: '700', color: WIRE.ink }}>기록을 남기면 질문이 생겨요</Text>
            <View style={{ flexDirection: 'row' }}>
              <WireButton title="기록하러 가기" onPress={a.openRecord} />
            </View>
          </Box>
        ) : (
          <>
            <LinkText title={`「${current.activityName}」에서 나온 질문 ⌄`} onPress={a.openPicker} />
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
      </ScrollView>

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
    </SafeAreaView>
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
  if (query.isPending) return <Text>질문 불러오는 중…</Text>;
  if (query.isError)
    return (
      <>
        <Hint>질문을 못 불러왔어요 ({v.errorCode})</Hint>
        <LinkText title="다시 시도" onPress={() => void query.refetch()} />
      </>
    );
  return (
    <View style={{ gap: 16 }}>
      {state && state.kind !== 'done' ? (
        <Box soft>
          <Text style={{ color: WIRE.ink }}>{QUESTION_STATE_TEXT[state.kind]}</Text>
          <LinkText title="질문 상태 자세히 ›" onPress={v.openQuestionState} />
        </Box>
      ) : null}
      {questions.length ? (
        <ChipWrap>
          <Chip label={`전체 ${questions.length}`} selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="해볼 것" selected={filter === 'try_next'} onPress={() => setFilter('try_next')} />
          <Chip label="상상해보기" selected={filter === 'imagine'} onPress={() => setFilter('imagine')} />
        </ChipWrap>
      ) : state?.kind === 'done' ? (
        <Hint>이 기록에서 나온 해볼 것·상상해보기 질문이 없어요</Hint>
      ) : null}
      {shown.map((q) => (
        <View key={q.id} onLayout={(e) => onLayoutQuestion(q.id, e.nativeEvent.layout.y)}>
          <QuestionCard question={q} onSaved={onSaved} onAlreadyDone={onAlreadyDone} />
        </View>
      ))}
    </View>
  );
}

// 질문 카드 (EXP-01-③·④·⑤): 유형 태그·질문·액션(출처는 안 보임) + 관련 경험 1개 + 관련 경험 더보기
function QuestionCard({ question, onSaved, onAlreadyDone }: { question: MyQuestion; onSaved: (q: MyQuestion) => void; onAlreadyDone: (q: MyQuestion) => void }) {
  const c = useQuestionCard(question, onSaved);
  return (
    <Box>
      {c.empty ? (
        // 관련 경험 없음 (EXP-01c): 질문만 보이고 아래에 빈 상태
        <>
          <Box soft>
            <TypeTag label={c.label} />
            <Text style={{ fontSize: 16, color: WIRE.ink }}>{question.text}</Text>
          </Box>
          <NoRelated question={question} />
        </>
      ) : (
        <Box soft>
          <TypeTag label={c.label} />
          <Text style={{ fontSize: 16, color: WIRE.ink }}>{question.text}</Text>
          <ChipWrap>
            <Chip label={question.saved ? '★ 담음' : '☆ 담기'} selected={question.saved} disabled={c.busy} onPress={c.toggleSave} />
            {question.type === 'try_next' ? (
              <Chip label={question.linkedExperienceId ? '해봤어요 ✓' : '이미 해봤어요'} selected={!!question.linkedExperienceId} onPress={() => onAlreadyDone(question)} />
            ) : (
              <Chip label={c.memoParts.note ? '메모 ✎' : '메모하기'} selected={!!c.memoParts.note} onPress={c.toggleMemo} />
            )}
          </ChipWrap>
          {c.memoParts.tried ? <Text style={{ fontSize: 13, color: WIRE.sub }}>해봤어요 답 · {c.memoParts.tried}</Text> : null}
          {c.memoOpen ? (
            <View style={{ gap: 6 }}>
              <Field value={c.memo} onChangeText={c.setMemo} placeholder="떠오른 생각을 적어 두세요" multiline />
              <View style={{ flexDirection: 'row' }}>
                <WireButton
                  title="메모 저장"
                  disabled={c.busy}
                  onPress={c.saveMemo}
                />
              </View>
            </View>
          ) : null}
          {c.errorText ? <Hint>{c.errorText}</Hint> : null}
          <RelatedLoadState pending={c.related.isPending} error={c.related.isError ? c.related.error : null} onRetry={() => void c.related.refetch()} />
          {c.top ? <RelatedCardBox card={c.top.card} questionId={question.id} /> : null}
        </Box>
      )}
      {!c.empty ? <LinkText title="관련 경험 더보기 ›" onPress={c.openRelated} /> : null}
    </Box>
  );
}

// 담기 완료 (EXP-01a): "다음에 해볼 것에 담았어요" + 담은 질문 수 + 5초 실행 취소
function SavedSheet({ question, onClose, onShowRelated }: { question: MyQuestion | null; onClose: () => void; onShowRelated: (q: MyQuestion) => void }) {
  const sh = useSavedSheet(question, onClose);
  if (!question) return null;
  return (
    <Sheet visible onClose={onClose} title="다음에 해볼 것에 담았어요">
      <Box soft>
        <Text style={{ fontSize: 13, color: WIRE.sub }}>{question.type === 'imagine' ? '상상해보기' : '해볼 것'}</Text>
        <Text style={{ fontSize: 16, color: WIRE.ink }}>{question.text}</Text>
      </Box>
      <Text style={{ color: WIRE.sub }}>
        담은 질문 {sh.count ?? '…'}개 / {QUESTION_SAVE_MAX}개
      </Text>
      {sh.canUndo ? <LinkText title="실행 취소" onPress={sh.undo} /> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <WireButton title="닫기" kind="secondary" onPress={onClose} />
        <WireButton title="관련 경험 보기" onPress={() => onShowRelated(question)} />
      </View>
    </Sheet>
  );
}

