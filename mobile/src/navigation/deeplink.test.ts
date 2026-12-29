// ROUTING 5장 딥링크 표 — 표를 바꾸면 이 테스트도 같이
import { describe, expect, it, jest } from '@jest/globals';

import { hrefForNotification } from './deeplink';
import { rememberDestination, takeDestination } from './pendingDestination';
import { isMyUserId, isWriteMoreQuestion } from './redirects';

const CASES: [string, Record<string, unknown>, string][] = [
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
    ['report_deleted', { report_id: 'r1' }, '/notifications'],
    ['report_restored', { experience_id: 'e1', qa_id: 'q1' }, '/notifications'],
    ['restriction_lifted', {}, '/notifications'],
    ['saved', {}, '/notifications'],
    ['verification', {}, '/notifications'],
    ['coffeechat_request', {}, '/notifications'],
    ['coffeechat_result', {}, '/notifications'],
    ['brand_new_type', { experience_id: 'e1' }, '/notifications'],
];

describe('hrefForNotification (ROUTING 5장)', () => {
  it.each(CASES)('%s %j → %s', (type, payload, href) => {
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

// P6 (12/29): ROUTING 5장 표의 모든 type 이 위 CASES 에 있는지, 목적지마다 라우트 파일이 있는지 — 표·코드·파일이 어긋나면 여기서 걸림
const fs = jest.requireActual<{ readFileSync: (p: string, e: 'utf8') => string; existsSync: (p: string) => boolean }>('fs');
const path = jest.requireActual<{ resolve: (...p: string[]) => string }>('path');

describe('ROUTING 5장 표 전체 (P6)', () => {
  const doc = fs.readFileSync(path.resolve('docs', 'ROUTING.md'), 'utf8');
  const section = doc.slice(doc.indexOf('## 5.'), doc.indexOf('## 6.'));
  const typesInDoc = section
    .split('\n')
    .filter((l) => l.startsWith('| `'))
    .flatMap((l) => [...l.split('|')[1].matchAll(/`([a-z_]+)`/g)].map((m) => m[1]));

  it('표에 있는 type 은 모두 테스트에 있음', () => {
    expect(typesInDoc.length).toBeGreaterThan(10);
    const tested = new Set(CASES.map(([t]) => t));
    expect(typesInDoc.filter((t) => !tested.has(t))).toEqual([]);
  });

  it('목적지 주소마다 app/(app) 에 라우트 파일이 있음', () => {
    const file = (href: string) => {
      const route = href.split('?')[0].replace(/\/(card|question|experience|activity|report)\/[^/]+/, '/$1/[id]');
      const base = path.resolve('app', '(app)', `.${route}`);
      return fs.existsSync(`${base}.tsx`) || fs.existsSync(path.resolve(base, 'index.tsx'));
    };
    const missing = [...new Set(CASES.map(([, , href]) => href))].filter((h) => !file(h));
    expect(missing).toEqual([]);
  });
});
