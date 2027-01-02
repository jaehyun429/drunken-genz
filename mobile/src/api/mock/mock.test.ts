// mock 저장소 (P2-T11): 정상 응답 + 흉내 내는 규칙 에러
import { beforeAll, beforeEach, describe, expect, it } from '@jest/globals';

import { HELPFUL_CHIPS, REPORT_REASONS } from '@/constants/choices';
import { QA_DAILY_MAX, QA_PER_CARD_MAX } from '@/constants/limits';

import type { Repos } from '../repositories';

import { MOCK_SPECIAL_ID as SPECIAL, createMockRepos, setMockDelay, setMockWriteRestricted } from './index';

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

  it('질문 남기기: 질문 받기 꺼짐 403, 글자 수, 연락처, 내 카드, 카드당 한도 → 응답은 새 질문', async () => {
    await expect(repos.qa.ask({ experienceId: SPECIAL.questionsOffCard, question: longQuestion(1) })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(repos.qa.ask({ experienceId: 'card-1', question: '짧아요' })).rejects.toMatchObject({ code: 'VALIDATION_FAILED', details: { field: 'question' } });
    await expect(repos.qa.ask({ experienceId: 'card-1', question: '연락 주세요 010-1234-5678' })).rejects.toMatchObject({ code: 'VALIDATION_FAILED', details: { pii: true } });
    await expect(repos.qa.ask({ experienceId: 'exp-1', question: longQuestion(1) })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    const first = await repos.qa.ask({ experienceId: 'card-1', question: longQuestion(0) });
    expect(first).toMatchObject({ isMine: true, status: 'waiting', answer: null, curiousCount: 0 });
    for (let i = 1; i < QA_PER_CARD_MAX; i++) await repos.qa.ask({ experienceId: 'card-1', question: longQuestion(i) });
    await expect(repos.qa.ask({ experienceId: 'card-1', question: longQuestion(9) })).rejects.toMatchObject({ code: 'QA_PER_CARD_LIMIT' });
    expect((await repos.cards.detail('card-1')).qa).toHaveLength(2 + QA_PER_CARD_MAX);
  });

  it('질문 남기기 하루 한도 · 글쓰기 제한', async () => {
    const targets = ['card-1', 'card-1', 'card-1', 'card-3', 'card-3', 'card-3'];
    for (let i = 0; i < QA_DAILY_MAX; i++) await repos.qa.ask({ experienceId: targets[i], question: longQuestion(i) });
    await expect(repos.qa.ask({ experienceId: targets[QA_DAILY_MAX], question: longQuestion(99) })).rejects.toMatchObject({ code: 'QA_DAILY_LIMIT' });
    setMockWriteRestricted('2027-01-05T00:00:00+09:00');
    await expect(repos.qa.answer(SPECIAL.myCardQa, '답')).rejects.toMatchObject({ code: 'WRITE_RESTRICTED', details: { until: '2027-01-05T00:00:00+09:00' } });
    setMockWriteRestricted(null);
  });

  it('내 질문 수정·삭제는 답변 전만 (QA-01-⑥)', async () => {
    expect(await repos.qa.edit('qa-2', longQuestion(5))).toMatchObject({ id: 'qa-2', question: longQuestion(5) });
    await expect(repos.qa.edit('qa-1', longQuestion(5))).rejects.toMatchObject({ code: 'NOT_FOUND' }); // 남의 질문
    await repos.qa.remove('qa-2');
    expect((await repos.cards.detail('card-1')).qa.map((q) => q.id)).toEqual(['qa-1']);
  });

  it('답변은 카드 주인만, 다시 보내면 수정됨, 지우면 기다림으로 + 👍 사라짐', async () => {
    await expect(repos.qa.answer('qa-1', '네')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await repos.qa.answer(SPECIAL.myCardQa, '직접 정하고 싶었어요')).toMatchObject({ status: 'answered', answerEdited: false });
    expect(await repos.qa.answer(SPECIAL.myCardQa, '직접 정했어요')).toMatchObject({ answer: '직접 정했어요', answerEdited: true });
    expect(await repos.qa.deleteAnswer(SPECIAL.myCardQa)).toMatchObject({ status: 'waiting', answer: null, helpfulCount: 0 });
  });

  it('나도 궁금해요 켬·끔, 내 질문엔 못 누름', async () => {
    expect(await repos.qa.curious('qa-1', true)).toMatchObject({ iCurious: true });
    const off = await repos.qa.curious('qa-1', false);
    expect(off.iCurious).toBe(false);
    await expect(repos.qa.curious('qa-2', true)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('도움이 된 이유: 답변마다 1번 (B-19), 기타는 글 필수', async () => {
    await expect(repos.qa.answerHelpful('qa-1', { chip: '기타', text: ' ' })).rejects.toMatchObject({ details: { field: 'text' } });
    await repos.qa.answerHelpful('qa-1', { chip: HELPFUL_CHIPS[0], text: null });
    await expect(repos.qa.answerHelpful('qa-1', { chip: HELPFUL_CHIPS[1], text: null })).rejects.toMatchObject({ code: 'HELPFUL_ALREADY_SENT', status: 409 });
    await expect(repos.qa.answerHelpful('qa-2', { chip: HELPFUL_CHIPS[0], text: null })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' }); // 답변 없음
  });

  it('신고: 질문은 내 화면에서 바로 빠짐, 답변은 숨김 표시. 삭제 안내', async () => {
    await repos.reports.report({ targetType: 'qa_answer', targetId: 'qa-1', reason: REPORT_REASONS[2], note: null, block: false });
    expect((await repos.cards.detail('card-1')).qa[0]).toMatchObject({ id: 'qa-1', answer: null, answerHidden: true });
    await expect(repos.reports.report({ targetType: 'qa_question', targetId: 'qa-1', reason: '기타', note: '', block: false })).rejects.toMatchObject({ details: { field: 'note' } });
    expect(await repos.reports.deleted(SPECIAL.deletedReport)).toMatchObject({ targetType: 'qa_question', reason: '홍보·광고', strikes: 1 });
    await expect(repos.reports.deleted('nope')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('카드·사용자·AI 질문 신고 (서버 대기, mock 만): 신고한 카드와 차단한 사람의 카드가 안 보임', async () => {
    const base = { reason: REPORT_REASONS[0], note: null, block: false };
    await repos.reports.report({ ...base, targetType: 'user', targetId: 'card-1' });
    expect((await repos.cards.list()).items.map((c) => c.id)).toContain('card-1');
    expect(await repos.reports.report({ ...base, targetType: 'ai_question', targetId: 'q-1' })).toMatchObject({ targetType: 'ai_question', blocked: false });
    await repos.reports.report({ ...base, targetType: 'card', targetId: 'card-1' });
    await expect(repos.cards.detail('card-1')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(repos.reports.report({ ...base, targetType: 'card', targetId: 'nope' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('신고 + 차단하면 그 카드가 안 보임', async () => {
    await repos.reports.report({ targetType: 'qa_answer', targetId: 'qa-1', reason: REPORT_REASONS[0], note: null, block: true });
    expect((await repos.cards.list()).items.map((c) => c.id)).toEqual(['card-2']);
    await expect(repos.cards.detail('card-1')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
