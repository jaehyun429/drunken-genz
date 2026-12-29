import { describe, expect, it } from '@jest/globals';

import { avatarFor, qaDate, qaMenu, similarSearchTerm } from './format';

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
