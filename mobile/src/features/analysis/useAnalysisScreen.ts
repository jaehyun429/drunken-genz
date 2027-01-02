// /analysis 로직 (ANA-01). 화면(AnalysisScreen)은 이 훅이 주는 값만 그린다 — 디자인(P3) 때 view 만 바꾼다
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText as commonErrorText, isAppError } from '@/api';
import { useProfileSentence } from '@/features/profile/useProfileSentence';
import type { CriteriaFeedback, PatternFeedback } from '@/models';

import { useAnalysis, useCriteriaFeedback, useCriteriaRetry, usePatternFeedback, useReanalyze } from './hooks';
import { editProblem, visiblePatterns } from './view';

export const errorText = (e: unknown): string | null => {
  if (!e) return null;
  // LLM 실패: 저장된 결과는 그대로라 다시 시도하면 됨 (API 명세 AI_UNAVAILABLE)
  if (isAppError(e) && e.code === 'AI_UNAVAILABLE') return '지금은 분석을 만들 수 없어요. 잠시 뒤 다시 시도해 주세요';
  return commonErrorText(e);
};

export function useAnalysisScreen() {
  const analysis = useAnalysis();
  const reanalyze = useReanalyze();
  const patternFeedback = usePatternFeedback();
  const criteriaFeedback = useCriteriaFeedback();
  const criteriaRetry = useCriteriaRetry();
  const profileSentence = useProfileSentence();

  const [showAll, setShowAll] = useState(false);
  // 수정할게요: 한 번에 한 문장만 고침 (패턴 id 또는 기준 문장)
  const [editing, setEditing] = useState<{ target: string; text: string; publicText?: string } | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  // 응답 바꾸기: 이미 응답한 패턴·문장에 버튼 4개를 다시 띄움 (응답을 보내면 닫힘)
  const [reopened, setReopened] = useState<string[]>([]);
  // 아니에요 → 새 문장을 못 찾음 (둘 다 null) — 칸이 사라지지 않게 안내를 남김 (ANA-01-④)
  const [retryEmpty, setRetryEmpty] = useState(false);
  const [criteriaTab, setCriteriaTab] = useState<'private' | 'public'>('private');
  const [scopeOpen, setScopeOpen] = useState(false);
  const close = (target: string) => setReopened((r) => r.filter((x) => x !== target));

  const a = analysis.data;
  const { shown, hiddenCount } = visiblePatterns(a?.patterns ?? [], showAll);
  const busy = patternFeedback.isPending || criteriaFeedback.isPending || criteriaRetry.isPending || reanalyze.isPending;

  const respond = (patternId: string, feedback: Exclude<PatternFeedback, 'edit'>) => patternFeedback.mutate({ patternId, feedback }, { onSuccess: () => close(patternId) });

  const startEdit = (target: string, text: string, publicText?: string) => {
    setEditError(null);
    setEditing({ target, text, publicText });
  };
  const saveEdit = () => {
    if (!editing) return;
    const problem = editProblem(editing.text) ?? (editing.publicText !== undefined ? editProblem(editing.publicText) : null);
    if (problem) return setEditError(problem);
    const target = editing.target;
    const done = { onSuccess: () => (setEditing(null), close(target)) };
    if (editing.target === 'criteria') {
      criteriaFeedback.mutate({ feedback: 'edit', editedPrivate: editing.text.trim(), editedPublic: editing.publicText?.trim() ?? null }, done);
    } else {
      patternFeedback.mutate({ patternId: editing.target, feedback: 'edit', editedText: editing.text.trim() }, done);
    }
  };

  return {
    analysis,
    a,
    shown,
    hiddenCount,
    showAll,
    toggleShowAll: () => setShowAll((v) => !v),
    busy,
    respond,
    editing,
    setEditText: (text: string) => setEditing((e) => (e ? { ...e, text } : e)),
    setEditPublicText: (publicText: string) => setEditing((e) => (e ? { ...e, publicText } : e)),
    startEdit,
    cancelEdit: () => setEditing(null),
    saveEdit,
    editError,
    reopened,
    reopen: (target: string) => setReopened((r) => [...r, target]),
    respondCriteria: (feedback: Exclude<CriteriaFeedback, 'edit'>) => criteriaFeedback.mutate({ feedback }, { onSuccess: () => close('criteria') }),
    // 아니에요 → 새 문장 (💰, 하루 3회)
    retryCriteria: () => criteriaRetry.mutate(undefined, { onSuccess: (c) => (close('criteria'), setRetryEmpty(c.private == null && c.public == null)) }),
    retryEmpty,
    profileSentence,
    criteriaTab,
    setCriteriaTab,
    scopeOpen,
    toggleScope: () => setScopeOpen((v) => !v),
    openRelated: (questionId: string) => router.push(`/question/${questionId}` as Href),
    reanalyze: () => reanalyze.mutate(),
    loadError: errorText(analysis.error),
    actionError: errorText(patternFeedback.error ?? criteriaFeedback.error ?? criteriaRetry.error ?? reanalyze.error),
    openEvidence: (experienceId: string) => router.push(`/experience/${experienceId}` as Href),
    newRecord: () => router.push('/record' as Href),
    back: () => (router.canGoBack() ? router.back() : router.replace('/' as Href)),
  };
}
