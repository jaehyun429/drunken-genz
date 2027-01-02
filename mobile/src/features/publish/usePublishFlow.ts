// 공개 흐름 로직 (PUB-01, ROUTING 4.4) — 화면 모양과 분리 (ROADMAP 2.9). view 는 PublishScreen
// 범위 → 미리보기(가림 제안 받기/그대로) → 확정. 409 STALE 이면 새 미리보기로 바꾸고 다시 확인. 공개 중이면 질문 받기·내리기·다시 공개
// Claude 안 부름 (가림 제안은 서버 규칙). 확정하면 DB 웹훅 → 재현 서버가 임베딩 → 관련 경험 후보가 됨
import { useState } from 'react';

import { isAppError } from '@/api';
import type { components } from '@server-api';
import { toPublishPreview } from '@/api/mappers';
import type { PublishPreview } from '@/models';

import { useMyExperience } from '@/features/archive/hooks';

import { useConfirmPublish, usePublishPreview, usePublishSettings, usePublishStatus, useUnpublish } from './hooks';
import { piiPlaces } from './piiPlaces';

export type PublishStep = 'status' | 'preview' | 'done';
export type Decision = 'accept' | 'keep';

// 409 details(새 미리보기 응답 통째) → 모델. 모양이 다르면 null (그땐 미리보기를 다시 받음)
export function previewFromStale(details: Record<string, unknown>): PublishPreview | null {
  if (typeof details.preview_hash !== 'string' || !details.preview || !Array.isArray(details.mask_suggestions)) return null;
  try {
    return toPublishPreview(details as unknown as components['schemas']['PublishPreview']);
  } catch {
    return null;
  }
}

// startAtPreview: 저장 완료에서 범위를 이미 골랐으면 미리보기부터 (ROUTING 4.4 ?start=preview)
export function usePublishFlow(experienceId: string | undefined, startAtPreview = false) {
  const status = usePublishStatus(experienceId);
  if (__DEV__ && status.isError) console.warn('[공개] 상태 실패', isAppError(status.error) ? `${status.error.code} ${status.error.message}` : status.error);
  const [step, setStep] = useState<PublishStep>(startAtPreview ? 'preview' : 'status');
  // 베타는 익명만 (프로필 공개는 학교 인증 뒤 — 서버가 403). TODO(기획): 인증 나오면 범위 고르기
  const visibility = 'anonymous' as const;
  const fetched = usePublishPreview(experienceId, visibility, step === 'preview');
  const [staleOverride, setStaleOverride] = useState<PublishPreview | null>(null);
  const [staleNotice, setStaleNotice] = useState(false);
  const preview = staleOverride ?? fetched.data ?? null;
  // 연락처가 걸린 글을 같이 보여주려고 내 원본을 읽음 (결정표 6). 막지 않고 경고만
  const mine = useMyExperience(experienceId);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [acceptQuestions, setAcceptQuestions] = useState(true);
  const confirm = useConfirmPublish();
  const unpublish = useUnpublish();
  const settings = usePublishSettings(experienceId ?? '');

  const published = !!status.data && status.data.visibility !== 'private' && status.data.visibility !== 'unknown';

  const startPreview = () => {
    setStaleOverride(null);
    setStaleNotice(false);
    setDecisions({});
    confirm.reset();
    setStep('preview');
    void fetched.refetch();
  };

  const decide = (field: string, d: Decision) => setDecisions((prev) => ({ ...prev, [field]: d }));

  const submit = () => {
    // 개발용 흔적 (12/27 에뮬레이터에서 눌렀는데 반영이 안 된 일 — 누름이 닿는지 Metro 로그로 확인)
    if (__DEV__) console.info('[공개] 확정 누름', { experienceId, hasPreview: !!preview, pending: confirm.isPending });
    if (!experienceId || !preview || confirm.isPending) return;
    confirm.mutate(
      { experienceId, visibility, maskDecisions: decisions, acceptQuestions, previewHash: preview.previewHash },
      {
        onSuccess: () => {
          if (__DEV__) console.info('[공개] 확정 성공');
          setStep('done');
        },
        onError: (e) => {
          if (__DEV__) console.warn('[공개] 확정 실패', isAppError(e) ? e.code : e);
          // 미리보기 뒤에 원본이 바뀜 → 새 미리보기로 바꾸고 다시 확인 받기 (CLAUDE.md 8장)
          if (isAppError(e) && e.code === 'PUBLISH_PREVIEW_STALE') {
            const next = previewFromStale(e.details);
            if (next) setStaleOverride(next);
            else void fetched.refetch();
            setDecisions({});
            setStaleNotice(true);
            confirm.reset();
          }
        },
      },
    );
  };

  return {
    status,
    published,
    step,
    setStep,
    startPreview,
    preview,
    previewQuery: fetched,
    piiPlaces: preview ? piiPlaces(preview.piiWarnings, mine.data) : [],
    staleNotice,
    decisions,
    decide,
    // 답을 안 고른 제안은 받아들인 것으로 (서버와 같음 — 가리는 쪽이 안전)
    decisionOf: (field: string): Decision => decisions[field] ?? 'accept',
    acceptQuestions,
    setAcceptQuestions,
    submit,
    confirm,
    unpublish,
    settings,
  };
}
