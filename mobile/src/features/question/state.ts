// 한 경험의 질문 상태 (P2-T6). 순수 함수 — state.test.ts
// 명세엔 batch pending/done/failed 만 있음. "batch 없음"은 서버가 저장 웹훅을 못 받았을 때 (sweep 이 72시간 안이면 나중에 만듦)
import { QUESTION_SLOW_NOTICE_MIN, QUESTION_SWEEP_MAX_AGE_HOURS } from '@/constants/limits';
import type { ExperienceQuestions } from '@/models';

export type QuestionStateKind =
  | 'preparing' // 준비 중 (다시 읽는 중)
  | 'slow' // 아직 준비 중이에요 (기다려도 안 옴 — 더 안 읽음)
  | 'expired' // batch 없이 72시간 넘음 → "질문 만들기"
  | 'failedConnection' // "다시 시도" (retry)
  | 'failedModel' // 안내만
  | 'done';

export type QuestionState = {
  kind: QuestionStateKind;
  // 화면이 몇 초마다 다시 읽을지 (상한은 훅이 셈)
  poll: boolean;
  canRetry: boolean;
  // done 에서는 확인 창 뒤 (지금 질문 중 담지 않은 건 사라짐)
  canRegenerate: boolean;
  noNew: boolean;
};

const MIN_MS = 60 * 1000;

// pollExpired = 다시 읽기 상한(2분)을 넘김 → 준비 중이어도 "아직 준비 중이에요"
export function questionState(data: ExperienceQuestions, now: number, pollExpired: boolean): QuestionState {
  const base = { poll: false, canRetry: false, canRegenerate: false, noNew: false };
  const { batch } = data;
  if (!batch) {
    const age = now - Date.parse(data.experienceCreatedAt);
    if (Number.isNaN(age) || age >= QUESTION_SWEEP_MAX_AGE_HOURS * 60 * MIN_MS) return { ...base, kind: 'expired', canRegenerate: true };
    if (age < QUESTION_SLOW_NOTICE_MIN * MIN_MS && !pollExpired) return { ...base, kind: 'preparing', poll: true };
    return { ...base, kind: 'slow' };
  }
  switch (batch.status) {
    case 'pending':
      return pollExpired ? { ...base, kind: 'slow' } : { ...base, kind: 'preparing', poll: true };
    case 'done':
      return { ...base, kind: 'done', canRegenerate: true, noNew: batch.noNew };
    case 'failed':
      // connection 만 retry 가 받음. 이유를 모르면(옛 행·새 값) retry 가 400 이라 안내만
      return batch.failureReason === 'connection' ? { ...base, kind: 'failedConnection', canRetry: true } : { ...base, kind: 'failedModel' };
    default:
      // 모르는 status → 기다리지 않고 "아직 준비 중이에요"
      return { ...base, kind: 'slow' };
  }
}

// TODO(기획): 문구 전부 임시
export const QUESTION_STATE_TEXT: Record<QuestionStateKind, string> = {
  preparing: '질문을 준비하고 있어요…',
  slow: '아직 준비 중이에요',
  expired: '아직 질문이 없어요',
  failedConnection: '질문을 만들다 연결이 끊겼어요',
  failedModel: '이 기록으로는 질문을 만들지 못했어요',
  done: '',
};
export const QUESTION_NO_NEW_TEXT = '새로 만들 질문이 없어요';
