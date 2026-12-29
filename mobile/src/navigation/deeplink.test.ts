// ROUTING 5장 딥링크 표 — 표를 바꾸면 이 테스트도 같이
import { describe, expect, it } from '@jest/globals';

import { hrefForNotification } from './deeplink';
import { rememberDestination, takeDestination } from './pendingDestination';
import { isMyUserId, isWriteMoreQuestion } from './redirects';

describe('hrefForNotification (ROUTING 5장)', () => {
  it.each([
    ['new_question', { experience_id: 'e1', qa_id: 'q1' }, '/card/e1?qa=q1'],
    ['answer', { experience_id: 'e1', qa_id: 'q1' }, '/card/e1?qa=q1'],
    ['new_question', { experience_id: 'e1' }, '/card/e1'],
    ['related_found', { question_ids: ['a', 'b'] }, '/question/a'],
    ['related_found', { question_ids: [] }, '/notifications'],
    ['reminder', { experience_id: 'e1' }, '/experience/e1/log/new'],
    ['draft', {}, '/record'],
    ['helpful', { experience_id: 'e1', qa_id: 'qa 1' }, '/card/e1?qa=qa%201'],
    ['helpful', {}, '/notifications'],
    ['activity_new', { activity_id: 'a1', activity_name: '멋사' }, '/activity/a1'],
    ['activity_new', {}, '/notifications'],
    ['write_restricted', { until: 'x' }, '/notifications'],
    ['content_deleted', { report_id: 'r1', reason: '홍보·광고' }, '/report/r1'],
    ['content_deleted', {}, '/notifications'],
    ['report_received', { report_id: 'r1' }, '/notifications'],
    ['saved', {}, '/notifications'],
    ['verification', {}, '/notifications'],
    ['coffeechat_request', {}, '/notifications'],
    ['coffeechat_result', {}, '/notifications'],
    ['brand_new_type', { experience_id: 'e1' }, '/notifications'],
  ])('%s %j → %s', (type, payload, href) => {
    expect(hrefForNotification({ notification_id: 'n1', type, payload })).toBe(href);
  });

  it('payload 가 모자라면 알림함', () => {
    expect(hrefForNotification({ type: 'new_question', payload: {} })).toBe('/notifications');
    expect(hrefForNotification({ type: 'reminder' })).toBe('/notifications');
    expect(hrefForNotification(null)).toBe('/notifications');
  });

  it('id 는 주소에 안전하게 넣는다', () => {
    expect(hrefForNotification({ type: 'reminder', payload: { experience_id: 'a/b' } })).toBe('/experience/a%2Fb/log/new');
  });
});

describe('리다이렉트 판단 (ROUTING 6장)', () => {
  it('write_more (뼈대 mock 규칙)', () => {
    expect(isWriteMoreQuestion('wm-1')).toBe(true);
    expect(isWriteMoreQuestion('q-1')).toBe(false);
  });
  it('내 프로필', () => {
    expect(isMyUserId('user-me', 'user-me')).toBe(true);
    expect(isMyUserId('user-2', 'user-me')).toBe(false);
    expect(isMyUserId('user-me', null)).toBe(false);
  });
});

describe('로그인 뒤 목적지 복원', () => {
  it('한 번 꺼내면 비워진다', () => {
    rememberDestination('/card/e1');
    expect(takeDestination()).toBe('/card/e1');
    expect(takeDestination()).toBeNull();
  });
});
