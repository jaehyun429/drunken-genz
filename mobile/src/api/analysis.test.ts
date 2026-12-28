// 분석 mock 저장소 — 선택 기준 응답·새 문장 하루 3회 (real 은 같은 인터페이스로 서버를 부름)
import { beforeAll, describe, expect, it } from '@jest/globals';

import { isAppError } from './AppError';
import { createMockRepos, setMockDelay } from './mock';

beforeAll(() => setMockDelay(0));

describe('analysis 저장소 (mock)', () => {
  it('맞아요·수정할게요 — 고친 문장은 edited_* 에, 원래 문장은 그대로', async () => {
    const { analysis } = createMockRepos();
    const before = (await analysis.get()).criteria;
    const edited = await analysis.criteriaFeedback({ feedback: 'edit', editedPrivate: '고친 문장이에요.' });
    expect(edited).toMatchObject({ feedback: 'edit', editedPrivate: '고친 문장이에요.', editedPublic: null, private: before.private });
    expect((await analysis.get()).criteria.editedPrivate).toBe('고친 문장이에요.');
  });

  it('아니에요 → 새 문장, 응답 지워짐, 3번 넘으면 ANALYSIS_CRITERIA_LIMIT', async () => {
    const { analysis } = createMockRepos();
    await analysis.criteriaFeedback({ feedback: 'yes' });
    const first = await analysis.criteriaRetry();
    expect(first).toMatchObject({ retryLeft: 2, feedback: null });
    await analysis.criteriaRetry();
    await analysis.criteriaRetry();
    const err = await analysis.criteriaRetry().catch((e) => e);
    expect(isAppError(err) && err.code).toBe('ANALYSIS_CRITERIA_LIMIT');
  });
});
