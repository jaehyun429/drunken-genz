import { describe, expect, it } from '@jest/globals';

import { ownExperienceId, toInboxItem } from '@/api/dbMappers';
import { hrefForNotification } from '@/navigation/deeplink';

import { inboxText, timeAgo } from './inboxText';

const n = (type: string, payload: Record<string, unknown> = {}, count = 1, activityName: string | null = null) => ({ type, payload, count, activityName });

describe('알림함 문구 (서버 text.py 와 같음)', () => {
  it('종류별', () => {
    expect(inboxText(n('new_question', {}, 2, '축제 운영'))).toBe('「축제 운영」에 질문이 왔어요');
    expect(inboxText(n('new_question'))).toBe('내 경험에 질문이 왔어요');
    expect(inboxText(n('related_found', {}, 4))).toBe('담은 질문에 맞는 경험이 4개 생겼어요');
    expect(inboxText(n('reminder', {}, 1, '연구실'))).toBe('「연구실」 이번 주 기록을 남겨볼까요?');
    expect(inboxText(n('content_deleted', { reason: '홍보·광고' }))).toBe('홍보·광고로 확인되어 글이 삭제됐어요');
    expect(inboxText(n('content_deleted', { reason: '기타' }))).toBe('신고 검토 결과 글이 삭제됐어요');
    expect(inboxText(n('write_restricted', { until: '2027-01-04T20:00:00+00:00' }))).toBe('1월 5일까지 질문과 답변을 남길 수 없어요');
    expect(inboxText(n('activity_new', { activity_name: '멋사' }, 2))).toBe('담아둔 「멋사」에 새 경험이 2개 올라왔어요');
    expect(inboxText(n('brand_new'))).toBe('새 알림이 있어요');
  });

  it('지난 시간', () => {
    const now = Date.parse('2026-12-29T12:00:00Z');
    expect(timeAgo('2026-12-29T11:59:40Z', now)).toBe('방금');
    expect(timeAgo('2026-12-29T11:15:00Z', now)).toBe('45분 전');
    expect(timeAgo('2026-12-29T02:00:00Z', now)).toBe('10시간 전');
    expect(timeAgo('2026-12-26T12:00:00Z', now)).toBe('3일 전');
  });
});

describe('알림 행', () => {
  it('payload 가 객체가 아니면 {}', () => {
    expect(toInboxItem({ id: 'a', type: 'x', payload: 'oops', count: 1, read: false, created_at: 't' }).payload).toEqual({});
  });

  it('내 경험 이름을 붙이는 종류만', () => {
    expect(ownExperienceId({ type: 'reminder', payload: { experience_id: 'e1' } })).toBe('e1');
    expect(ownExperienceId({ type: 'answer', payload: { experience_id: 'e1' } })).toBeNull();
    expect(ownExperienceId({ type: 'new_question', payload: [] })).toBeNull();
  });

  it('누르면 갈 곳은 deeplink.ts 한 곳 (푸시와 같은 규칙)', () => {
    expect(hrefForNotification({ type: 'reminder', payload: { experience_id: 'e1' } })).toBe('/experience/e1/log/new');
    expect(hrefForNotification({ type: 'activity_new', payload: { activity_id: 'a1' } })).toBe('/notifications');
  });
});
