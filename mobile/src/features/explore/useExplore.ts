// 탐색 로직 (EXP-01·01a·01b·01c·01e) — 12/29 모양과 분리 (ROADMAP 2.9). view 는 ExploreScreen. 동작은 예전 ExploreScreen 안의 것 그대로
// 데이터: 질문·담기·메모·해봤어요는 Supabase 직접(Claude 안 부름) · 관련 경험은 POST /related (서버 LLM 재정렬 → 💰, 캐시됨)
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { ScrollViewInstance } from 'react-native';

import { isAppError } from '@/api';
import { QUESTION_SAVE_MAX } from '@/constants/limits';
import { useMyExperiences } from '@/features/archive/hooks';
import { useExperienceQuestions, useRelated, useSavedQuestionCount, useUpdateQuestion } from '@/features/question/hooks';
import { startRecordForQuestion } from '@/features/record/startForQuestion';
import type { MyExperience, MyQuestion } from '@/models';

import { memoPatch, questionMemo } from './memo';
import { QUESTION_TYPE_LABEL } from './parts';

export type Filter = 'all' | 'try_next' | 'imagine';
// 담기 실행 취소가 보이는 시간 (EXP-01a-③, POL-10)
export const UNDO_MS = 5000;

// 탐색 전체: 어느 기록의 질문을 볼지, 시트들(기록 고르기·담기 완료·해봤어요)
// scroll 은 화면이 만들어 넘김 (돌려주는 값에 ref 를 넣으면 렌더 중 ref 접근이 됨 — react-hooks/refs)
export function useQuestionsExplore(scroll: RefObject<ScrollViewInstance | null>) {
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

  return {
    list,
    experiences,
    current,
    filter,
    setFilter,
    onLayoutQuestion: (id: string, y: number) => (positions.current[id] = y),
    openSearch: () => router.push('/search' as Href),
    openRecord: () => router.push('/record' as Href),
    // 기록 고르기 시트 (탐색할 기록 / 해봤어요에 이을 기록)
    picker,
    openPicker: () => setPicker('explore'),
    closePicker: () => setPicker(null),
    pickerCurrentId: picker === 'link' ? linkPickId : (current?.id ?? null),
    pick,
    // 담기 완료 시트 (EXP-01a)
    savedSheet,
    onSaved: setSavedSheet,
    closeSaved: () => setSavedSheet(null),
    showRelated: (q: MyQuestion) => {
      setSavedSheet(null);
      const y = positions.current[q.id];
      if (y !== undefined) scroll.current?.scrollTo({ y, animated: true });
    },
    // 이미 해봤어요 시트 (EXP-01b) — 다른 기록에서 고른 것을 맨 위에
    doneFor,
    onAlreadyDone: setDoneFor,
    linkExperiences: linkPickId ? [...experiences.filter((e) => e.id === linkPickId), ...experiences.filter((e) => e.id !== linkPickId)] : experiences,
    closeDone: () => {
      setDoneFor(null);
      setLinkPickId(null);
    },
    newRecordFor: (q: MyQuestion) => void startRecordForQuestion(q),
    moreRecords: () => setPicker('link'),
  };
}

// 한 기록의 질문 목록 (해볼 것·상상해보기만 — 더 적어보기는 12/10 부터 홈에서)
export function useExperienceQuestionsView(experienceId: string, filter: Filter) {
  const { query, state } = useExperienceQuestions(experienceId);
  const questions = (query.data?.questions ?? []).filter((q) => q.type === 'try_next' || q.type === 'imagine');
  return {
    query,
    state,
    questions,
    shown: questions.filter((q) => filter === 'all' || q.type === filter),
    errorCode: query.error ? (isAppError(query.error) ? query.error.code : String(query.error)) : null,
    openQuestionState: () => router.push({ pathname: '/experience/[id]/questions', params: { id: experienceId } } as unknown as Href),
  };
}

// 질문 카드 (EXP-01-③·④·⑤): 담기·메모·해봤어요 + 관련 경험 1개
export function useQuestionCard(question: MyQuestion, onSaved: (q: MyQuestion) => void) {
  const related = useRelated({ questionId: question.id });
  const update = useUpdateQuestion();
  const [memoOpen, setMemoOpen] = useState(false);
  const memoParts = questionMemo(question);
  const [memo, setMemo] = useState(memoParts.note);
  const top = related.data?.pages[0]?.items[0];
  return {
    related,
    top,
    // 관련 경험 없음 (EXP-01c): 질문만 + 빈 상태
    empty: related.isSuccess && !top,
    label: question.type === 'try_next' || question.type === 'imagine' ? QUESTION_TYPE_LABEL[question.type] : '',
    busy: update.isPending,
    toggleSave: () => update.mutate({ id: question.id, patch: { saved: !question.saved } }, { onSuccess: (q) => (q.saved ? onSaved(q) : undefined) }),
    memoParts,
    memoOpen,
    toggleMemo: () => setMemoOpen((o) => !o),
    memo,
    setMemo,
    saveMemo: () => update.mutate({ id: question.id, patch: memoPatch(question, memo) }, { onSuccess: () => setMemoOpen(false) }),
    errorText: isAppError(update.error) ? (update.error.code === 'QUESTION_SAVE_LIMIT' ? `${QUESTION_SAVE_MAX}개까지 담을 수 있어요` : `바꾸지 못했어요 (${update.error.code})`) : null,
    openRelated: () => router.push({ pathname: '/question/[id]', params: { id: question.id } } as unknown as Href),
  };
}

// 담기 완료 시트 (EXP-01a): 담은 질문 수 + 5초 실행 취소
export function useSavedSheet(question: MyQuestion | null, onClose: () => void) {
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
  return {
    count: count.data,
    canUndo: !!question && undoOpenFor === question.id,
    undo: () => question && update.mutate({ id: question.id, patch: { saved: false } }, { onSuccess: onClose }),
  };
}
