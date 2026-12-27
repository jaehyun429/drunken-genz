// 질문 상태 (P2-T6): batch 없음 3단계 · 진행 중(+상한) · 실패 2가지 · 완료
import { describe, expect, it } from '@jest/globals';

import { QUESTION_SLOW_NOTICE_MIN, QUESTION_SWEEP_MAX_AGE_HOURS } from '@/constants/limits';
import type { ExperienceQuestions, QuestionBatch } from '@/models';

import { questionState } from './state';

const NOW = Date.parse('2026-12-27T12:00:00Z');
const MIN = 60 * 1000;
const savedAgo = (ms: number) => new Date(NOW - ms).toISOString();
const batch = (patch: Partial<QuestionBatch>): QuestionBatch => ({
  id: 'b',
  generation: 1,
  status: 'done',
  failureReason: null,
  noNew: false,
  createdAt: savedAgo(0),
  finishedAt: null,
  ...patch,
});
const data = (b: QuestionBatch | null, ageMs = MIN): ExperienceQuestions => ({ experienceCreatedAt: savedAgo(ageMs), batch: b, questions: [] });

describe('questionState', () => {
  it.each([
    ['batch 없음, 방금 저장', data(null, MIN), false, 'preparing', true],
    ['batch 없음, 방금이지만 다시 읽기 2분 넘김', data(null, MIN), true, 'slow', false],
    ['batch 없음, 10분 지남 (경계)', data(null, QUESTION_SLOW_NOTICE_MIN * MIN), false, 'slow', false],
    ['batch 없음, 72시간 바로 전', data(null, QUESTION_SWEEP_MAX_AGE_HOURS * 60 * MIN - 1), false, 'slow', false],
    ['batch 없음, 72시간 (sweep 이 안 집음)', data(null, QUESTION_SWEEP_MAX_AGE_HOURS * 60 * MIN), false, 'expired', false],
    ['진행 중', data(batch({ status: 'pending' })), false, 'preparing', true],
    ['진행 중인데 2분 넘김 (서버 꺼짐)', data(batch({ status: 'pending' })), true, 'slow', false],
    ['실패 connection', data(batch({ status: 'failed', failureReason: 'connection' })), false, 'failedConnection', false],
    ['실패 model', data(batch({ status: 'failed', failureReason: 'model' })), false, 'failedModel', false],
    ['실패 이유 모름', data(batch({ status: 'failed', failureReason: 'unknown' })), false, 'failedModel', false],
    ['완료', data(batch({ status: 'done' })), false, 'done', false],
    ['모르는 status', data(batch({ status: 'unknown' })), false, 'slow', false],
  ] as const)('%s → %s', (_name, d, pollExpired, kind, poll) => {
    const s = questionState(d, NOW, pollExpired);
    expect(s.kind).toBe(kind);
    expect(s.poll).toBe(poll);
  });

  it('버튼: retry 는 connection 실패에서만, 다시 만들기는 완료·만료에서만 (model 실패는 둘 다 없음)', () => {
    const at = (b: QuestionBatch | null, age = MIN) => questionState(data(b, age), NOW, false);
    expect(at(batch({ status: 'failed', failureReason: 'connection' }))).toMatchObject({ canRetry: true, canRegenerate: false });
    expect(at(batch({ status: 'failed', failureReason: 'model' }))).toMatchObject({ canRetry: false, canRegenerate: false });
    expect(at(batch({ status: 'done' }))).toMatchObject({ canRetry: false, canRegenerate: true });
    expect(at(null, 100 * 60 * MIN)).toMatchObject({ canRetry: false, canRegenerate: true });
    expect(at(null)).toMatchObject({ canRetry: false, canRegenerate: false });
    expect(at(batch({ status: 'pending' }))).toMatchObject({ canRetry: false, canRegenerate: false });
  });

  it('no_new 는 완료에 실어 보냄', () => {
    expect(questionState(data(batch({ status: 'done', noNew: true })), NOW, false).noNew).toBe(true);
  });
});
