// mock 저장소 (P2-T11): 정상 응답 + 흉내 내는 규칙 에러
import { beforeAll, beforeEach, describe, expect, it } from '@jest/globals';

import { QA_DAILY_MAX, QA_PER_CARD_MAX } from '@/constants/limits';

import type { Repos } from '../repositories';

import { MOCK_SPECIAL_ID as SPECIAL, createMockRepos, setMockDelay } from './index';

let repos: Repos;
beforeAll(() => setMockDelay(0));
// 테스트마다 새 메모리 상태
beforeEach(() => {
  repos = createMockRepos();
});

const longQuestion = (n: number) => `질문을 남겨 봅니다 ${n}번째 질문이에요`;

describe('카드', () => {
  it('목록 → 다음 쪽 → 끝', async () => {
    const first = await repos.cards.list();
    expect(first.items.map((c) => c.id)).toEqual(['card-1', 'card-2']);
    const second = await repos.cards.list({ cursor: first.nextCursor ?? undefined });
    expect(second.items.map((c) => c.id)).toEqual(['card-3']);
    expect(second.nextCursor).toBeNull();
  });

  it('분야로 거름', async () => {
    expect((await repos.cards.list({ genre: '경영·마케팅' })).items.map((c) => c.id)).toEqual(['card-2']);
  });

  it('상세, 없는 id 는 NOT_FOUND', async () => {
    expect((await repos.cards.detail('card-1')).qa).toHaveLength(2);
    await expect(repos.cards.detail('nope')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('반응을 남기면 상세에 보임', async () => {
    await repos.cards.react({ experienceId: 'card-2', chip: '나는 반대였어' });
    expect((await repos.cards.detail('card-2')).myReaction).toEqual({ chip: '나는 반대였어', note: null });
  });

  it('관련 경험 0개 (notify_on_related 흐름)', async () => {
    expect((await repos.cards.related({ questionId: 'q-1' })).items).toHaveLength(2);
    expect(await repos.cards.related({ questionId: SPECIAL.relatedEmptyQuestion })).toEqual({ items: [], nextCursor: null });
  });

  it('검색: 2글자 미만은 빈 결과, group 하나면 나머지 null', async () => {
    expect((await repos.cards.search({ q: '예' })).content?.total).toBe(0);
    const onlyQa = await repos.cards.search({ q: '예비', group: 'qa' });
    expect(onlyQa.activities).toBeNull();
    expect(onlyQa.qa?.items).toHaveLength(1);
  });
});

describe('질문', () => {
  it('다시 만들기 한도 → 429 QUESTION_REGEN_LIMIT, 더 적어보기에 답하면 1번 더', async () => {
    expect((await repos.questions.regenerate('exp-1')).status).toBe('pending');
    await expect(repos.questions.regenerate('exp-1')).rejects.toMatchObject({
      code: 'QUESTION_REGEN_LIMIT',
      status: 429,
      details: { limit: 1, window_hours: 24 },
    });
    await repos.questions.answer('wm-1', '포스터 마감이 밀려서 범위를 줄였어요');
    expect((await repos.questions.regenerate('exp-1')).status).toBe('pending');
  });

  it('더 적어보기 빈 답은 VALIDATION_FAILED', async () => {
    await expect(repos.questions.answer('wm-1', '  ')).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});

describe('분석', () => {
  it('피드백 "아니에요"면 숨김, 다시 불러오면 반영', async () => {
    const p = await repos.analysis.feedback({ patternId: 'pattern-1', feedback: 'no' });
    expect(p).toMatchObject({ feedback: 'no', hidden: true });
    expect((await repos.analysis.get()).patterns[0].feedback).toBe('no');
  });
});

describe('공개', () => {
  it('미리보기 → 확정 → 상태 → 내리기', async () => {
    const preview = await repos.publish.preview('exp-1', 'anonymous');
    const result = await repos.publish.confirm({
      experienceId: 'exp-1',
      visibility: 'anonymous',
      maskDecisions: {},
      acceptQuestions: true,
      previewHash: preview.previewHash,
    });
    expect(result.visibility).toBe('anonymous');
    expect((await repos.publish.status('exp-1')).visibility).toBe('anonymous');
    await repos.publish.unpublish('exp-1');
    expect((await repos.publish.status('exp-1')).visibility).toBe('private');
  });

  it('profile 공개는 PROFILE_VERIFICATION_REQUIRED', async () => {
    await expect(repos.publish.preview('exp-1', 'profile')).rejects.toMatchObject({ code: 'PROFILE_VERIFICATION_REQUIRED' });
  });

  it('exp-stale: 처음 확정은 STALE + 새 미리보기, 새 hash 로 다시 확정하면 통과', async () => {
    const first = await repos.publish.preview(SPECIAL.staleExperience, 'anonymous');
    const input = { experienceId: SPECIAL.staleExperience, visibility: 'anonymous' as const, maskDecisions: {}, acceptQuestions: true };
    const error = await repos.publish.confirm({ ...input, previewHash: first.previewHash }).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: 'PUBLISH_PREVIEW_STALE', status: 409 });
    const again = await repos.publish.preview(SPECIAL.staleExperience, 'anonymous');
    expect(again.previewHash).not.toBe(first.previewHash);
    await expect(repos.publish.confirm({ ...input, previewHash: again.previewHash })).resolves.toMatchObject({ visibility: 'anonymous' });
  });
});

describe('공식 활동·연락처', () => {
  it('2글자 미만은 빈 목록, 띄어쓰기 무시', async () => {
    expect(await repos.activities.search('대')).toEqual([]);
    expect((await repos.activities.search('대학 축제')).map((a) => a.id)).toEqual(['act-1']);
  });

  it('연락처 찾고 지운 글', async () => {
    const r = await repos.pii.check('연락 주세요 010-1234-5678');
    expect(r.found[0].type).toBe('phone');
    expect(r.cleaned).toBe('연락 주세요');
  });
});

describe('서버 미구현 7개', () => {
  it('남의 프로필: 공개·비공개·미입력 구분, 차단은 NOT_FOUND', async () => {
    const p = await repos.profiles.getPublic('user-2');
    expect(p.school).toEqual({ kind: 'value', value: '서울 소재 대학' });
    expect(p.major).toEqual({ kind: 'hidden' });
    expect(p.grade).toEqual({ kind: 'empty' });
    await expect(repos.profiles.getPublic(SPECIAL.blockedUser)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('정리 확인 실패는 AI_UNAVAILABLE, 흐름 요약', async () => {
    expect((await repos.recordAi.summarize('exp-1')).alreadySelected).toEqual(['포스터 제작']);
    await expect(repos.recordAi.summarize(SPECIAL.summarizeFailExperience)).rejects.toMatchObject({ code: 'AI_UNAVAILABLE', status: 503 });
    expect((await repos.recordAi.flowSummary('exp-1')).logCount).toBe(4);
  });

  it('질문 남기기: 질문 받기 꺼짐 403, 글자 수, 연락처, 카드당 한도', async () => {
    await expect(repos.qa.ask({ experienceId: SPECIAL.questionsOffCard, type: '조건', question: longQuestion(1) })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(repos.qa.ask({ experienceId: 'card-1', type: '조건', question: '짧아요' })).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: { field: 'question' },
    });
    await expect(repos.qa.ask({ experienceId: 'card-1', type: '조건', question: '연락 주세요 010-1234-5678' })).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: { pii: true },
    });
    for (let i = 0; i < QA_PER_CARD_MAX; i++) await repos.qa.ask({ experienceId: 'card-1', type: '조건', question: longQuestion(i) });
    await expect(repos.qa.ask({ experienceId: 'card-1', type: '조건', question: longQuestion(9) })).rejects.toMatchObject({
      code: 'QA_PER_CARD_LIMIT',
    });
    expect((await repos.cards.detail('card-1')).qa).toHaveLength(2 + QA_PER_CARD_MAX);
  });

  it('질문 남기기 하루 한도', async () => {
    // 카드당 한도에 안 걸리게 내 카드(exp-1)와 card-1 에 나눠서
    const targets = ['card-1', 'card-1', 'card-1', 'exp-1', 'exp-1', 'exp-1'];
    for (let i = 0; i < QA_DAILY_MAX; i++) await repos.qa.ask({ experienceId: targets[i], type: '조건', question: longQuestion(i) });
    await expect(repos.qa.ask({ experienceId: targets[QA_DAILY_MAX], type: '조건', question: longQuestion(99) })).rejects.toMatchObject({
      code: 'QA_DAILY_LIMIT',
    });
  });

  it('답하기는 카드 주인만', async () => {
    await expect(repos.qa.answer('qa-1', '네')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await repos.qa.answer(SPECIAL.myCardQa, '직접 정하고 싶었어요');
    expect((await repos.cards.detail('exp-1')).qa[0]).toMatchObject({ status: 'answered', answer: '직접 정하고 싶었어요' });
  });

  it('도움이 된 이유는 카드당 1번', async () => {
    await repos.qa.helpful('qa-1', { chip: '조건을 알게 됐어요', text: null });
    await expect(repos.qa.helpful('qa-2', { chip: '기준이 생겼어요', text: null })).rejects.toMatchObject({
      code: 'HELPFUL_ALREADY_SENT',
      status: 409,
    });
  });

  it('신고 + 차단하면 그 카드가 안 보임', async () => {
    await repos.reports.report({ targetType: 'experience', targetId: 'card-1', reason: '불쾌한 내용', note: null, block: true });
    expect((await repos.cards.list()).items.map((c) => c.id)).toEqual(['card-2']);
    await expect(repos.cards.detail('card-1')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
