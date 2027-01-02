import { describe, expect, it } from '@jest/globals';

import { avatarFor, helpfulProblem, reportProblem, lengthProblem, qaDate, qaMenu, qaWriteErrorText, similarSearchTerm } from './format';

const now = Date.parse('2026-12-29T12:00:00Z');

describe('Q&A 표시', () => {
  it('작성일: 7일 안은 상대, 그 뒤는 한국 날짜', () => {
    expect(qaDate('2026-12-29T11:59:30Z', now)).toBe('방금');
    expect(qaDate('2026-12-29T09:00:00Z', now)).toBe('3시간 전');
    expect(qaDate('2026-12-26T12:00:00Z', now)).toBe('3일 전');
    expect(qaDate('2026-12-22T12:00:01Z', now)).toBe('6일 전');
    expect(qaDate('2026-11-23T16:00:00Z', now)).toBe('2026.11.24');
  });

  it('그림은 닉네임마다 고정, 동물 첫 글자', () => {
    expect(avatarFor('부지런한 펭귄')).toEqual(avatarFor('부지런한 펭귄'));
    expect(avatarFor('부지런한 펭귄').letter).toBe('펭');
  });

  it('비슷한 경험: 공식 활동 이름 → 분야', () => {
    expect(similarSearchTerm({ official: { name: '멋사', verified: true, org: null, period: null }, genre: '개발·IT', activityName: 'x' })).toBe('멋사');
    expect(similarSearchTerm({ official: null, genre: '행사 운영', activityName: 'x' })).toBe('행사 운영');
  });

  it('⋯ 메뉴: 내 질문은 답변 전만 수정·삭제, 남의 글은 신고, 작성자는 내 답변 수정·삭제', () => {
    expect(qaMenu({ isMine: true, answer: null, answerHidden: false }, 'question', false)).toEqual(['edit', 'delete']);
    expect(qaMenu({ isMine: true, answer: '답', answerHidden: false }, 'question', false)).toEqual([]);
    expect(qaMenu({ isMine: false, answer: null, answerHidden: false }, 'question', false)).toEqual(['reportQuestion']);
    expect(qaMenu({ isMine: false, answer: '답', answerHidden: false }, 'answer', false)).toEqual(['reportAnswer']);
    expect(qaMenu({ isMine: false, answer: '답', answerHidden: false }, 'answer', true)).toEqual(['editAnswer', 'deleteAnswer']);
    expect(qaMenu({ isMine: false, answer: null, answerHidden: true }, 'answer', false)).toEqual([]);
  });
});

describe('Q&A 쓰기', () => {
  it('글자 수', () => {
    expect(lengthProblem('짧아요', 10, 500)).toBe('10자 이상 적어 주세요');
    expect(lengthProblem('가'.repeat(501), 10, 500)).toBe('500자까지 적을 수 있어요');
    expect(lengthProblem('  ', 1, 500)).toBe('내용을 적어 주세요');
    expect(lengthProblem('동선은 누가 정했나요? 궁금해요', 10, 500)).toBeNull();
  });

  it('에러 글', () => {
    expect(qaWriteErrorText({ code: 'QA_DAILY_LIMIT', details: { limit: 5 } }, 'ask')).toMatch('5개까지');
    expect(qaWriteErrorText({ code: 'WRITE_RESTRICTED', details: { until: '2027-01-04T20:00:00+00:00' } }, 'ask')).toBe('1월 5일까지 질문과 답변을 남길 수 없어요');
    expect(qaWriteErrorText({ code: 'FORBIDDEN' }, 'ask')).toBe('작성자가 질문을 받지 않아요');
    expect(qaWriteErrorText({ code: 'FORBIDDEN' }, 'edit')).toMatch('답변이 달려서');
    expect(qaWriteErrorText({ code: 'VALIDATION_FAILED', details: { pii: ['phone'] } }, 'answer')).toMatch('연락처');
    expect(qaWriteErrorText({ code: 'UNKNOWN' }, 'ask')).toBeNull();
  });
});

describe('도움이 된 이유 (QA-03)', () => {
  it('하나 골라야 하고, 기타만 글 필수 80자', () => {
    expect(helpfulProblem(null, '')).toMatch('골라');
    expect(helpfulProblem('바로 해볼 수 있는 방법을 얻었어요', '')).toBeNull();
    expect(helpfulProblem('기타', ' ')).toMatch('적어');
    expect(helpfulProblem('기타', '가'.repeat(81))).toMatch('80자');
    expect(helpfulProblem('기타', '일정표 예시')).toBeNull();
  });
});

describe('신고 (QA-05)', () => {
  it('사유 하나 필수, 기타만 글 필수 80자', () => {
    expect(reportProblem(null, '')).toMatch('골라');
    expect(reportProblem('홍보·광고', '')).toBeNull();
    expect(reportProblem('기타', '')).toMatch('적어');
    expect(reportProblem('기타', '가'.repeat(81))).toMatch('80자');
  });
});
