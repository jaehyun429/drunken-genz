// 정리 확인 로직 (REC-08 "기록 확인", 12/28) — 모양과 분리 (ROADMAP 2.9). view 는 screens/RecordReviewScreen
// AI 칩 뽑기(/summarize, 소윤)는 서버가 없음 → 명세의 "AI 실패 시 고른 버블만 표시" 모양. 서버가 생기면 AI 칩을 '자동'으로 켜서 더함
// 고른 칩을 눌러 끄고 켬 → 맞아요 때 바뀌었으면 기록 수정(Supabase update, Claude 안 부름)
// 더 적어보기 = 이 기록의 write_more 질문(최대 2) → 답은 서버 POST /questions/{id}/answer (Claude 안 부름, question.answer 에 — B-16)
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';

import { isAppError, repos } from '@/api';
import { ERROR_MESSAGES } from '@/constants/errors';
import { QUESTION_ANSWER_MAX } from '@/constants/limits';
import { useMyExperience } from '@/features/archive/hooks';
import { useExperienceQuestions } from '@/features/question/hooks';

import { fieldsFromExperience, validateForSave, type RecordFields } from './fields';
import { useUpdateExperience } from './hooks';
import { chipsChanged, reviewGroups, toggleReviewChip, type ReviewGroupKey } from './review';

export function useRecordReview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const experience = useMyExperience(id);
  const questions = useExperienceQuestions(id);
  const update = useUpdateExperience();
  const [fields, setFields] = useState<RecordFields | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 처음 받았을 때 한 번 칸을 채움 (바꾼 칩이 다시 받기로 덮이지 않게)
  useEffect(() => {
    if (experience.data && !fields) {
      const t = setTimeout(() => setFields(fieldsFromExperience(experience.data)), 0);
      return () => clearTimeout(t);
    }
  }, [experience.data, fields]);

  const original = experience.data ? fieldsFromExperience(experience.data) : null;
  const writeMore = (questions.query.data?.questions ?? []).filter((q) => q.type === 'write_more' && !q.answer).slice(0, 2);
  const problems = fields ? validateForSave(fields) : [];
  const goDetail = () => id && router.replace({ pathname: '/experience/[id]', params: { id } } as unknown as Href);

  const toggle = (key: ReviewGroupKey, chip: string) => {
    if (!fields) return;
    const r = toggleReviewChip(fields, key, chip);
    setLimitHit(!r.ok);
    setFields(r.fields);
  };

  // 맞아요 → 칩이 바뀌었으면 저장, 적은 답 보내기 → 경험 상세 (REC-08-④)
  const confirm = async () => {
    if (!fields || !experience.data || saving) return;
    const changed = !!original && chipsChanged(original, fields);
    // 칩을 안 바꿨으면 기록은 저장하지 않으므로 검사도 안 함 (상황이 빈 예전 기록도 답은 남길 수 있게)
    if (changed && problems.length) return setError(problems[0].reason);
    setSaving(true);
    setError(null);
    try {
      if (changed) {
        await update.mutateAsync({ id: experience.data.id, input: fields, lastUpdatedAt: experience.data.updatedAt });
      }
      for (const q of writeMore) {
        const text = (answers[q.id] ?? '').trim();
        if (text) await repos.questions.answer(q.id, text);
      }
      goDetail();
    } catch (e) {
      setError(isAppError(e) ? `${ERROR_MESSAGES[e.code]} (${e.code})` : String(e));
    } finally {
      setSaving(false);
    }
  };

  return {
    id,
    experience,
    fields,
    groups: fields ? reviewGroups(fields) : [],
    toggle,
    limitHit,
    changed: !!(original && fields && chipsChanged(original, fields)),
    questionsState: questions.state,
    writeMore,
    answers,
    setAnswer: (qid: string, text: string) => setAnswers((a) => ({ ...a, [qid]: text.slice(0, QUESTION_ANSWER_MAX) })),
    // 내가 쓴 원문 (REC-08-③)
    originals: experience.data
      ? [...Object.entries(experience.data.didNotes), ...Object.entries(experience.data.situationNotes)].filter(([, n]) => n.trim()).map(([c, n]) => `${c}: ${n}`)
      : [],
    oneLiner: experience.data?.oneLiner ?? null,
    confirm,
    saving,
    error,
    skip: goDetail,
    edit: () => id && router.replace({ pathname: '/record/activity', params: { editId: id } } as unknown as Href),
  };
}
