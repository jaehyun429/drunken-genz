// 활동 페이지 (ACT-01·01a, 재현 #55): 응답 → 모델, mock 담기
import { beforeAll, describe, expect, it } from '@jest/globals';

import * as fx from './__fixtures__/server';
import { toActivityPage, toActivitySave, toSavedActivities } from './mappers';
import { createMockRepos, setMockDelay } from './mock';

beforeAll(() => setMockDelay(0));

describe('활동 페이지', () => {
  it('후기 카드·Q&A·비슷한 활동, 신고한 답변은 글을 내려주지 않음', () => {
    const p = toActivityPage(fx.activityPage);
    expect(p.activity).toMatchObject({ id: 'act-1', name: '대학 축제 운영', experienceCount: 12 });
    expect(p.reviews?.items).toHaveLength(1);
    expect(p.reviews?.nextCursor).toBe('r2');
    expect(p.qa?.items[0]).toMatchObject({ askerNickname: '익명의 두더지', curiousCount: 4, answer: '열 명쯤이요' });
    const hidden = toActivityPage({ ...fx.activityPage, qa: { ...fx.activityPage.qa, items: [{ ...fx.activityPage.qa.items[0], answer_hidden: true }] } });
    expect(hidden.qa?.items[0]).toMatchObject({ answer: null, answerHidden: true });
  });

  it('경험 적음: 후기·Q&A 없음 + 비슷한 활동', () => {
    const p = toActivityPage(fx.activityPageFew);
    expect(p).toMatchObject({ few: true, reviews: null, qa: null });
    expect(p.similar[0].id).toBe('act-1');
  });

  it('mock 담기 → 페이지에 saved·notify, 빼기, 없는 활동은 NOT_FOUND', async () => {
    const { activities } = createMockRepos();
    expect(await activities.save('act-2', true)).toEqual({ activityId: 'act-2', saved: true, notify: true });
    expect(await activities.page('act-2')).toMatchObject({ saved: true, notify: true });
    expect((await activities.unsave('act-2')).saved).toBe(false);
    await expect(activities.page('nope')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(toActivitySave({ activity_id: 'a', saved: false, notify: false })).toEqual({ activityId: 'a', saved: false, notify: false });
  });
});

describe('담은 활동 (보관소, N8)', () => {
  it('응답 → 모델', () => {
    expect(
      toSavedActivities({
        items: [{ id: 'a', name: '멋사', organizer: null, genre: '개발·IT', type: null, experience_count: null, notify: true, saved_at: '2026-12-29T00:00:00+00:00' }],
      }),
    ).toEqual([{ id: 'a', name: '멋사', organizer: null, genre: '개발·IT', type: null, experienceCount: null, notify: true, savedAt: '2026-12-29T00:00:00+00:00' }]);
  });

  it('mock: 담으면 목록에, 빼면 빠짐', async () => {
    const repos = createMockRepos();
    expect(await repos.activities.saved()).toEqual([]);
    await repos.activities.save('act-1', true);
    expect((await repos.activities.saved()).map((a) => [a.id, a.notify])).toEqual([['act-1', true]]);
    await repos.activities.unsave('act-1');
    expect(await repos.activities.saved()).toEqual([]);
  });
});
