// /explore — 탐색 (지은님 프로토타입 EXP-01·01a·01b·01c·01e, 12/27 와이어프레임)
// 내 경험 하나 → 그 경험의 질문(해볼 것·상상해보기) → 질문마다 관련 경험 1개 미리보기. 더 적어보기는 탐색에서 빼고 홈에서 (12/10)
// 데이터: 질문·담기·메모·해봤어요는 Supabase 직접(Claude 안 부름) · 관련 경험은 POST /related (서버가 LLM 재정렬 → 💰, 지금은 늘 mock)
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { QUESTION_SAVE_MAX } from '@/constants/limits';
import { useMyExperiences } from '@/features/archive/hooks';
import { ExploreStub } from '@/features/cards/screens/CardStubs';
import { useExperienceQuestions, useRelated, useSavedQuestionCount, useUpdateQuestion } from '@/features/question/hooks';
import { QUESTION_STATE_TEXT } from '@/features/question/state';
import { startRecordForQuestion } from '@/features/record/startForQuestion';
import type { MyExperience, MyQuestion } from '@/models';
import { Box, Chip, ChipWrap, Field, Hint, LinkText, ScreenHeader, Sheet, TypeTag, WIRE, WireButton } from '@/ui/wire';

import { memoPatch, questionMemo } from './memo';
import { AlreadyDoneSheet, ExperiencePickerSheet, NoRelated, QUESTION_TYPE_LABEL, RelatedCardBox, RelatedLoadState } from './parts';

type Filter = 'all' | 'try_next' | 'imagine';
// 담기 실행 취소가 보이는 시간 (EXP-01a-③, POL-10)
const UNDO_MS = 5000;

export function ExploreScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  // ROUTING 4장 ?mode=cards (공개 카드 목록)는 프로토타입에 없어 예전 뼈대 그대로 둠
  if (mode === 'cards') return <ExploreStub />;
  return <QuestionsExplore />;
}

function QuestionsExplore() {
  const params = useLocalSearchParams<{ experienceId?: string }>();
  const list = useMyExperiences();
  const experiences = list.data?.pages.flatMap((p) => p.items) ?? [];
  // 기본은 가장 최근 기록 (EXP-01-①)
  const current = experiences.find((e) => e.id === params.experienceId) ?? experiences[0] ?? null;
  const [picker, setPicker] = useState<'explore' | 'link' | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [savedSheet, setSavedSheet] = useState<MyQuestion | null>(null);
  const [doneFor, setDoneFor] = useState<MyQuestion | null>(null);
  const [linkPickId, setLinkPickId] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const positions = useRef<Record<string, number>>({});

  const pick = (e: MyExperience) => {
    setPicker(null);
    if (picker === 'link') {
      setLinkPickId(e.id);
      return;
    }
    setFilter('all');
    router.setParams({ experienceId: e.id });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top']}>
      <ScreenHeader title="탐색" />
      {/* EXP-03-① 내 질문에서 / 찾아보기 — 찾아보기는 별도 주소 /search (ROUTING R-7) */}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16 }}>
        <Chip label="내 질문에서" selected onPress={() => undefined} />
        <Chip label="찾아보기" onPress={() => router.push('/search' as Href)} />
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
              <WireButton title="기록하러 가기" onPress={() => router.push('/record' as Href)} />
            </View>
          </Box>
        ) : (
          <>
            <LinkText title={`「${current.activityName}」에서 나온 질문 ⌄`} onPress={() => setPicker('explore')} />
            <ExperienceQuestions
              experience={current}
              filter={filter}
              setFilter={setFilter}
              onSaved={setSavedSheet}
              onAlreadyDone={setDoneFor}
              onLayoutQuestion={(id, y) => (positions.current[id] = y)}
            />
          </>
        )}
      </ScrollView>

      <ExperiencePickerSheet
        visible={picker !== null}
        onClose={() => setPicker(null)}
        experiences={experiences}
        currentId={picker === 'link' ? linkPickId : (current?.id ?? null)}
        onPick={pick}
        hasMore={!!list.hasNextPage}
        onMore={() => void list.fetchNextPage()}
      />
      <SavedSheet
        question={savedSheet}
        onClose={() => setSavedSheet(null)}
        onShowRelated={(q) => {
          setSavedSheet(null);
          const y = positions.current[q.id];
          if (y !== undefined) scroll.current?.scrollTo({ y, animated: true });
        }}
      />
      <AlreadyDoneSheet
        key={doneFor?.id ?? 'none'}
        question={doneFor}
        experiences={linkPickId ? [...experiences.filter((e) => e.id === linkPickId), ...experiences.filter((e) => e.id !== linkPickId)] : experiences}
        onClose={() => {
          setDoneFor(null);
          setLinkPickId(null);
        }}
        onNewRecord={(q) => void startRecordForQuestion(q)}
        onMoreRecords={() => setPicker('link')}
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
  const { query, state } = useExperienceQuestions(experience.id);
  if (query.isPending) return <Text>질문 불러오는 중…</Text>;
  if (query.isError)
    return (
      <>
        <Hint>질문을 못 불러왔어요 ({isAppError(query.error) ? query.error.code : String(query.error)})</Hint>
        <LinkText title="다시 시도" onPress={() => void query.refetch()} />
      </>
    );
  // 더 적어보기는 탐색에서 뺌 (12/10, 홈에서)
  const questions = query.data.questions.filter((q) => q.type === 'try_next' || q.type === 'imagine');
  const shown = questions.filter((q) => filter === 'all' || q.type === filter);
  return (
    <View style={{ gap: 16 }}>
      {state && state.kind !== 'done' ? (
        <Box soft>
          <Text style={{ color: WIRE.ink }}>{QUESTION_STATE_TEXT[state.kind]}</Text>
          <LinkText title="질문 상태 자세히 ›" onPress={() => router.push({ pathname: '/experience/[id]/questions', params: { id: experience.id } } as unknown as Href)} />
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
  const related = useRelated({ questionId: question.id });
  const update = useUpdateQuestion();
  const [memoOpen, setMemoOpen] = useState(false);
  const memoParts = questionMemo(question);
  const [memo, setMemo] = useState(memoParts.note);
  const top = related.data?.pages[0]?.items[0];
  const empty = related.isSuccess && !top;
  const label = question.type === 'try_next' || question.type === 'imagine' ? QUESTION_TYPE_LABEL[question.type] : '';
  const toggleSave = () =>
    update.mutate({ id: question.id, patch: { saved: !question.saved } }, { onSuccess: (q) => (q.saved ? onSaved(q) : undefined) });
  return (
    <Box>
      {empty ? (
        // 관련 경험 없음 (EXP-01c): 질문만 보이고 아래에 빈 상태
        <>
          <Box soft>
            <TypeTag label={label} />
            <Text style={{ fontSize: 16, color: WIRE.ink }}>{question.text}</Text>
          </Box>
          <NoRelated question={question} />
        </>
      ) : (
        <Box soft>
          <TypeTag label={label} />
          <Text style={{ fontSize: 16, color: WIRE.ink }}>{question.text}</Text>
          <ChipWrap>
            <Chip label={question.saved ? '★ 담음' : '☆ 담기'} selected={question.saved} disabled={update.isPending} onPress={toggleSave} />
            {question.type === 'try_next' ? (
              <Chip label={question.linkedExperienceId ? '해봤어요 ✓' : '이미 해봤어요'} selected={!!question.linkedExperienceId} onPress={() => onAlreadyDone(question)} />
            ) : (
              <Chip label={memoParts.note ? '메모 ✎' : '메모하기'} selected={!!memoParts.note} onPress={() => setMemoOpen((o) => !o)} />
            )}
          </ChipWrap>
          {memoParts.tried ? <Text style={{ fontSize: 13, color: WIRE.sub }}>해봤어요 답 · {memoParts.tried}</Text> : null}
          {memoOpen ? (
            <View style={{ gap: 6 }}>
              <Field value={memo} onChangeText={setMemo} placeholder="떠오른 생각을 적어 두세요" multiline />
              <View style={{ flexDirection: 'row' }}>
                <WireButton
                  title="메모 저장"
                  disabled={update.isPending}
                  onPress={() => update.mutate({ id: question.id, patch: memoPatch(question, memo) }, { onSuccess: () => setMemoOpen(false) })}
                />
              </View>
            </View>
          ) : null}
          {isAppError(update.error) ? (
            <Hint>{update.error.code === 'QUESTION_SAVE_LIMIT' ? `${QUESTION_SAVE_MAX}개까지 담을 수 있어요` : `바꾸지 못했어요 (${update.error.code})`}</Hint>
          ) : null}
          <RelatedLoadState pending={related.isPending} error={related.isError ? related.error : null} onRetry={() => void related.refetch()} />
          {top ? <RelatedCardBox card={top.card} questionId={question.id} /> : null}
        </Box>
      )}
      {!empty ? <LinkText title="관련 경험 더보기 ›" onPress={() => router.push({ pathname: '/question/[id]', params: { id: question.id } } as unknown as Href)} /> : null}
    </Box>
  );
}

// 담기 완료 (EXP-01a): "다음에 해볼 것에 담았어요" + 담은 질문 수 + 5초 실행 취소
function SavedSheet({ question, onClose, onShowRelated }: { question: MyQuestion | null; onClose: () => void; onShowRelated: (q: MyQuestion) => void }) {
  const count = useSavedQuestionCount();
  const update = useUpdateQuestion();
  const [undoOpenFor, setUndoOpenFor] = useState<string | null>(null);
  useEffect(() => {
    if (!question) return;
    const show = setTimeout(() => setUndoOpenFor(question.id), 0);
    const hide = setTimeout(() => setUndoOpenFor(null), UNDO_MS);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [question]);
  if (!question) return null;
  return (
    <Sheet visible onClose={onClose} title="다음에 해볼 것에 담았어요">
      <Box soft>
        <Text style={{ fontSize: 13, color: WIRE.sub }}>{question.type === 'imagine' ? '상상해보기' : '해볼 것'}</Text>
        <Text style={{ fontSize: 16, color: WIRE.ink }}>{question.text}</Text>
      </Box>
      <Text style={{ color: WIRE.sub }}>
        담은 질문 {count.data ?? '…'}개 / {QUESTION_SAVE_MAX}개
      </Text>
      {undoOpenFor === question.id ? (
        <LinkText
          title="실행 취소"
          onPress={() => update.mutate({ id: question.id, patch: { saved: false } }, { onSuccess: onClose })}
        />
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <WireButton title="닫기" kind="secondary" onPress={onClose} />
        <WireButton title="관련 경험 보기" onPress={() => onShowRelated(question)} />
      </View>
    </Sheet>
  );
}

