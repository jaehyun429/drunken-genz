// 탐색 (EXP-01·02, 12/27): 카드 글자, 추천 기록, 질문 바꾸기 칸·담기 20개
import { beforeAll, describe, expect, it, jest } from '@jest/globals';

import * as fx from '@/api/__fixtures__/db';
import { toQuestionUpdate } from '@/api/dbMappers';
import { setMockDelay } from '@/api/mock';
import { createMockQuestionStore } from '@/api/mock/questions';
import { cardPeriodLabel, conditionChips } from '@/features/cards/format';
import type { MyExperience, MyQuestion } from '@/models';

import { doneAnswerPatch, memoPatch, questionMemo, splitMemo } from './memo';
import { recommendRecords } from './parts';

beforeAll(() => setMockDelay(0));

describe('카드 글자', () => {
  it('기간: 같은 해 2025.10~12, 해 넘김 2025.11~2026.02, 숨김·없음 null', () => {
    expect(cardPeriodLabel({ start: '2025-10', end: '2025-12', hidden: false })).toBe('2025.10~12');
    expect(cardPeriodLabel({ start: '2025-11', end: '2026-02', hidden: false })).toBe('2025.11~2026.02');
    expect(cardPeriodLabel({ start: '2025-10', end: null, hidden: false })).toBe('2025.10~');
    expect(cardPeriodLabel({ start: '2026-05', end: '2026-05', hidden: false })).toBe('2026.05');
    expect(cardPeriodLabel({ start: '2025-10', end: '2025-12', hidden: true })).toBeNull();
  });
  it('조건 jsonb → 칩 (모양 다른 값은 뺌)', () => {
    expect(conditionChips({ scale: ['6~15명'], my_role: ['총괄'], 규모: 3, method: '대면' })).toEqual(['6~15명', '총괄', '대면']);
  });
});

describe('이미 해봤어요 — 추천 기록 (EXP-01b-2-①)', () => {
  const e = (id: string, genre: string): MyExperience => ({ id, genre } as MyExperience);
  const q = { experienceId: 'src' } as MyQuestion;
  it('질문이 나온 기록은 빼고, 같은 분야 먼저, 최대 3개', () => {
    const list = [e('src', '행사 운영'), e('a', '개발·IT'), e('b', '행사 운영'), e('c', '개발·IT'), e('d', '행사 운영')];
    expect(recommendRecords(list, q).map((x) => x.id)).toEqual(['b', 'd', 'a']);
  });
});

describe('질문 바꾸기 (Supabase update)', () => {
  it('앱이 쓸 수 있는 칸만, 빈 메모는 null', () => {
    expect(toQuestionUpdate({ saved: true, memo: '  ', linkedExperienceId: 'exp-2', notifyOnRelated: true })).toEqual({
      saved: true,
      memo: null,
      linked_experience_id: 'exp-2',
      notify_on_related: true,
    });
    expect(Object.keys(toQuestionUpdate({ memo: '생각' }))).toEqual(['memo']);
  });

  it('mock: 담기 20개 넘으면 QUESTION_SAVE_LIMIT, 해봤어요 연결, 담은 수', async () => {
    const store = createMockQuestionStore('done');
    const { questions } = await store.repo.forExperience({ userId: 'user-me', experienceId: 'exp-1' });
    const tryNext = questions.find((x) => x.type === 'try_next')!;
    store.setSavedElsewhere(19);
    expect((await store.repo.update({ userId: 'user-me', id: tryNext.id, patch: { saved: true } })).saved).toBe(true);
    expect(await store.repo.savedCount({ userId: 'user-me' })).toBe(20);
    const imagine = questions.find((x) => x.type === 'imagine')!;
    await expect(store.repo.update({ userId: 'user-me', id: imagine.id, patch: { saved: true } })).rejects.toMatchObject({ code: 'QUESTION_SAVE_LIMIT' });
    expect((await store.repo.update({ userId: 'user-me', id: tryNext.id, patch: { linkedExperienceId: 'exp-2' } })).linkedExperienceId).toBe('exp-2');
    // 딥링크로 들어온 뼈대 id
    expect((await store.repo.getOne({ userId: 'user-me', id: fx.questionRowBase.id })).id).toBe('q-1');
  });
});

describe('메모·해봤어요 답 한 칸 (B-08 임시)', () => {
  it('해봤어요 답: done_answer 먼저, 옛 memo 줄은 읽기만 (B-08)', () => {
    expect(splitMemo(null)).toEqual({ note: '', tried: null });
    const legacy = { memo: '생각 메모\n[해봤어요] 일정부터 모았을 것', doneAnswer: null };
    expect(questionMemo(legacy)).toEqual({ note: '생각 메모', tried: '일정부터 모았을 것' });
    expect(questionMemo({ ...legacy, doneAnswer: '새 답' }).tried).toBe('새 답');
    // 새 답: done_answer 에만 쓰고 옛 줄은 memo 에서 지움
    expect(doneAnswerPatch(legacy, '새 답')).toEqual({ doneAnswer: '새 답', memo: '생각 메모' });
    expect(doneAnswerPatch({ memo: '생각 메모', doneAnswer: null }, '새 답')).toEqual({ doneAnswer: '새 답' });
    expect(doneAnswerPatch(legacy, '  ')).toEqual({});
    // 메모만 고칠 때: 옮겨지기 전 옛 줄은 남기고, done_answer 가 있으면 안 붙임 ([해봤어요] 를 새로 붙이지 않음)
    expect(memoPatch(legacy, '고친 메모')).toEqual({ memo: '고친 메모\n[해봤어요] 일정부터 모았을 것' });
    expect(memoPatch({ ...legacy, doneAnswer: '새 답' }, '고친 메모')).toEqual({ memo: '고친 메모' });
    expect(memoPatch({ memo: null, doneAnswer: '새 답' }, '메모')).toEqual({ memo: '메모' });
  });
});

describe('공개 409 STALE (PUB-01)', () => {
  it('details(새 미리보기 응답 통째) → 모델, 모양이 다르면 null', async () => {
    const { previewFromStale } = jest.requireActual<typeof import('@/features/publish/usePublishFlow')>('@/features/publish/usePublishFlow');
    const sfx = jest.requireActual<typeof import('@/api/__fixtures__/server')>('@/api/__fixtures__/server');
    const p = previewFromStale({ ...sfx.publishPreview, preview_hash: 'hash-2' } as unknown as Record<string, unknown>);
    expect(p?.previewHash).toBe('hash-2');
    expect(previewFromStale({ preview: {} })).toBeNull();
  });
});
