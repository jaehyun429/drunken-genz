// 알림함 mock — 메모리에만. 종류마다 하나씩 (문구·이동 확인용). id 는 screens.ts MOCK_ID 와 같은 값 (import 하면 순환이라 글자로)
import type { InboxItem } from '@/models';

import type { InboxRepo } from '../repositories';

import { mockDelay } from './config';

const MOCK_ID = { card: 'card-1', qa: 'qa-1', question: 'q-1', experience: 'exp-1' } as const;

const at = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const item = (id: string, type: string, payload: Record<string, unknown>, hoursAgo: number, extra: Partial<InboxItem> = {}): InboxItem => ({
  id,
  type,
  payload,
  count: 1,
  read: false,
  createdAt: at(hoursAgo),
  activityName: null,
  ...extra,
});

export function createMockInboxRepo(): InboxRepo {
  const items: InboxItem[] = [
    item('n-1', 'new_question', { experience_id: MOCK_ID.card, qa_id: MOCK_ID.qa }, 1, { count: 2, activityName: '학교 축제 운영' }),
    item('n-2', 'answer', { experience_id: MOCK_ID.card, qa_id: MOCK_ID.qa }, 3),
    item('n-3', 'related_found', { question_ids: [MOCK_ID.question] }, 20, { count: 3 }),
    item('n-4', 'reminder', { experience_id: MOCK_ID.experience }, 30, { activityName: '연구실 인턴', read: true }),
    item('n-5', 'activity_new', { activity_id: 'act-1', activity_name: '멋쟁이사자처럼 대학' }, 50, { count: 2, read: true }),
    item('n-6', 'write_restricted', { until: '2027-01-05T00:00:00+00:00' }, 80, { read: true }),
    item('n-7', 'brand_new_type', {}, 100, { read: true }),
  ];
  return {
    async list() {
      await mockDelay();
      return { items: [...items], nextCursor: null };
    },
    async unreadCount() {
      await mockDelay();
      return items.filter((i) => !i.read).length;
    },
    async setRead({ ids, read }) {
      await mockDelay();
      for (const i of items) if (!ids || ids.includes(i.id)) i.read = read;
    },
  };
}
