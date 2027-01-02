// /record/{step} 로직 (REC-01~07, ROUTING 4.3) — 12/29 모양과 분리 (ROADMAP 2.9). view 는 screens/RecordStepScreen
// 단계를 열면 lastStep 을 남기고, 칸 입력·다음·저장. 동작은 예전 RecordStubs.tsx 그대로
import { router, useFocusEffect, useNavigation, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { repos } from '@/api';
import { isAppError } from '@/api/AppError';
import { useSession } from '@/auth/session';
import { useMyExperience } from '@/features/archive/hooks';

import { RECORD_STEPS, type RecordStep } from './draft';
import { useDraftStore } from './draftStore';
import { cleanChips, fieldsFromExperience, readFields, stepReady, validateForSave, type RecordFields } from './fields';
import { useCreateExperience, useUpdateExperience } from './hooks';
import { useRecordFlow } from './RecordFlow';
import { OFFICIAL_PICK_KEY, type OfficialPick } from './screens/StepFields';
import { LINK_QUESTION_KEY, readLinkQuestion } from './startForQuestion';
import { BASE_UPDATED_AT, hasTyped, readOfficialPick, stepHref, uniqueSteps, wantsSummarize } from './step';

export function useRecordStep(step: RecordStep) {
  const { editId } = useRecordFlow();
  const navigation = useNavigation();
  const touchStep = useDraftStore((s) => s.touchStep);
  const setField = useDraftStore((s) => s.setField);
  const setFields = useDraftStore((s) => s.setFields);
  const clearNew = useDraftStore((s) => s.clearNew);
  const clearEdit = useDraftStore((s) => s.clearEdit);
  const draft = useDraftStore((s) => (editId ? s.editDrafts[editId] : s.newDraft));
  const create = useCreateExperience();
  const update = useUpdateExperience();
  const saving = create.isPending || update.isPending;
  const [devOpen, setDevOpen] = useState(false);
  const { userId } = useSession();

  useFocusEffect(
    useCallback(() => {
      touchStep(step, editId);
    }, [touchStep, step, editId]),
  );

  // 수정 모드: 저장된 경험으로 칸을 한 번 채운다 (버전 확인용 updated_at 도 같이)
  const existing = useMyExperience(editId);
  const loaded = !editId || draft?.fields[BASE_UPDATED_AT] !== undefined;
  useEffect(() => {
    if (editId && !loaded && existing.data) {
      setFields({ ...fieldsFromExperience(existing.data), [BASE_UPDATED_AT]: existing.data.updatedAt }, editId);
    }
  }, [editId, loaded, existing.data, setFields]);

  const fields = readFields(draft?.fields ?? {});
  const official = readOfficialPick(draft?.fields[OFFICIAL_PICK_KEY]);
  // 탐색 "새 기록 남기기"에서 왔으면 그 질문 (EXP-01b-③). 새 기록만
  const linkQuestion = editId ? null : readLinkQuestion(draft?.fields[LINK_QUESTION_KEY]);
  const problems = validateForSave(fields);
  const error = create.error ?? update.error;

  const index = RECORD_STEPS.indexOf(step);
  const next = RECORD_STEPS[index + 1];
  const canSave = problems.length === 0 && !saving;
  const closeFlow = () => navigation.getParent()?.goBack(); // 쓴 내용이 있으면 record/_layout 이 "임시저장하고 나갈까요?"
  const goBack = () => {
    if (index === 0) closeFlow();
    else if (router.canGoBack()) router.back();
    else router.replace(stepHref(RECORD_STEPS[index - 1], editId));
  };
  const goNext = () => {
    if (next) router.push(stepHref(next, editId));
  };

  // 저장: 검사 → insert/update → draft 지우고 저장 완료로. 실패하면 draft 는 폰에 그대로 (REC-07-④ "기기에 보관하고 다시 시도")
  const save = () => {
    if (saving || problems.length) return; // 저장 중 다시 누름 무시 (두 번 저장 방지)
    const summarize = wantsSummarize(fields);
    const done = (experienceId: string) => {
      // 탐색에서 누른 질문에 자동 연결 → 탐색에서 '해봤어요 ✓'. 실패해도 저장은 끝난 것 (연결은 탐색에서 다시 할 수 있음)
      if (linkQuestion && userId) {
        repos.myQuestions
          .update({ userId, id: linkQuestion.id, patch: { linkedExperienceId: experienceId } })
          .catch((e: unknown) => console.warn('[질문 자동 연결 실패]', isAppError(e) ? e.code : e));
      }
      if (editId) clearEdit(editId);
      else clearNew();
      router.replace({ pathname: '/record/saved', params: { id: experienceId, ...(summarize ? { summarize: '1' } : {}) } } as unknown as Href);
    };
    if (editId) {
      const lastUpdatedAt = draft?.fields[BASE_UPDATED_AT];
      if (typeof lastUpdatedAt !== 'string') return;
      update.mutate({ id: editId, input: fields, lastUpdatedAt }, { onSuccess: (e) => done(e.id) });
    } else {
      create.mutate(fields, { onSuccess: (e) => done(e.id) });
    }
  };

  // 충돌 뒤: 최신 내용을 다시 받아 칸을 덮어쓴다 (ROUTING 6장 "다시 불러오기")
  const reload = async () => {
    const fresh = await existing.refetch();
    if (editId && fresh.data) setFields({ ...fieldsFromExperience(fresh.data), [BASE_UPDATED_AT]: fresh.data.updatedAt }, editId);
    update.reset();
  };

  const stepProblems = problems.filter((p) => p.step === step);
  // 저장 버튼은 6단계부터 (01/02 지은 결정 5, ROUTING 4.3)
  const saveStep = index >= RECORD_STEPS.indexOf('feelings');

  return {
    editId,
    draft,
    index,
    total: RECORD_STEPS.length,
    loaded,
    existing,
    fields,
    official,
    linkQuestion,
    problems,
    // 1~5단계: 그 단계 첫 문제 (손댄 뒤에만)
    stepHint: !saveStep && !editId && stepProblems.length && hasTyped(step, fields) ? stepProblems[0].reason : null,
    // 6단계부터 (또는 수정 모드): 빠진 칸 → 그 단계로 가는 줄
    // 상황이 필수가 되기 전(01/02 전)에 쓴 기록 — 수정할 때 채우라고 안내
    needsSituation: !!editId && loaded && !!existing.data && !cleanChips(existing.data.situationChips).length && problems.some((p) => p.field === 'situationChips'),
    missing: (saveStep || editId) && problems.length ? uniqueSteps(problems) : [],
    // 수정 모드는 어느 단계에서든 저장 (ROUTING R-3)
    editSaveButton: !!editId && !saveStep,
    ready: stepReady(step, fields),
    canSave,
    saving,
    error,
    set: <K extends keyof RecordFields>(key: K, value: RecordFields[K]) => setField(key, value, editId),
    setAll: (all: RecordFields) => setFields(all, editId),
    setOfficial: (pick: OfficialPick | null) => setField(OFFICIAL_PICK_KEY, pick, editId),
    goBack,
    goNext,
    goStep: (s: RecordStep) => router.navigate(stepHref(s, editId)),
    save,
    reload: () => void reload(),
    devOpen,
    toggleDev: () => setDevOpen((o) => !o),
  };
}
