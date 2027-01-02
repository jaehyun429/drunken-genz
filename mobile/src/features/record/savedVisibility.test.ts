// 저장 완료 공개 범위 (결정표 8-2)
import { beforeAll, describe, expect, it } from '@jest/globals';

import { setMockDelay } from '@/api/mock';
import { createMockPublishDefaultRepo } from '@/api/mock/publishDefault';

import { PUBLISH_DEFAULT_OPTIONS } from '@/features/settings/publishDefaultOptions';

import { defaultToSave, savedVisibility } from './savedVisibility';

beforeAll(() => setMockDelay(0));

describe('저장 완료 공개 범위', () => {
  it('처음엔 나만 보기·체크 안 됨, 저장된 범위가 있으면 그것이 골라져 있음', () => {
    expect(savedVisibility({}, null)).toEqual({ visibility: 'private', sameForAll: false });
    expect(savedVisibility({}, undefined)).toEqual({ visibility: 'private', sameForAll: false });
    expect(savedVisibility({}, 'anonymous')).toEqual({ visibility: 'anonymous', sameForAll: true });
    expect(savedVisibility({}, 'profile').visibility).toBe('private'); // 학교 인증 전
  });

  it('이 화면에서 고른 것이 먼저, 체크를 끄면 저장값을 지움', () => {
    expect(savedVisibility({ visibility: 'private' }, 'anonymous')).toEqual({ visibility: 'private', sameForAll: true });
    expect(defaultToSave({ visibility: 'anonymous', sameForAll: true })).toBe('anonymous');
    expect(defaultToSave({ visibility: 'anonymous', sameForAll: false })).toBeNull();
  });

  it('설정(SET-02)의 선택지 → 저장 완료에서 그 값이 골라져 있음, 기록마다 묻기는 체크 없이 나만 보기부터', () => {
    expect(PUBLISH_DEFAULT_OPTIONS.map((o) => [o.value, o.locked])).toEqual([[null, false], ['private', false], ['anonymous', false], ['profile', true]]);
    for (const o of PUBLISH_DEFAULT_OPTIONS.filter((x) => !x.locked)) {
      expect(savedVisibility({}, o.value)).toEqual({ visibility: o.value ?? 'private', sameForAll: o.value !== null });
    }
  });

  it('mock 저장소는 사람마다 따로', async () => {
    const repo = createMockPublishDefaultRepo();
    await repo.set({ userId: 'a', visibility: 'anonymous' });
    expect(await repo.get('a')).toBe('anonymous');
    expect(await repo.get('b')).toBeNull();
    await repo.set({ userId: 'a', visibility: null });
    expect(await repo.get('a')).toBeNull();
  });
});
