// 분석 → 내 프로필에 넣기 (POL-37)
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { repos } from '@/api';
import { createMockRepos, setMockDelay } from '@/api/mock';
import type { MyProfile } from '@/models';

import { sentencePatch, sentenceState, useProfileSentence } from './useProfileSentence';

jest.mock('@/auth/session', () => ({ useSession: () => ({ userId: 'user-me' }), DEV_USER_ID: 'user-me' }));

const show = (bio: boolean): MyProfile['show'] => ({ school: false, major: false, grade: false, bio, qa: false });

beforeEach(() => {
  setMockDelay(0);
  Object.assign(repos, createMockRepos());
});

describe('내 프로필에 넣기', () => {
  it('확인 전엔 없음, 확인해도 기본은 꺼짐, 켜고 끄기', async () => {
    await repos.myProfile.update({ userId: 'user-me', patch: { bio: null } });
    const render = () => {
      const qc = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false }, mutations: { gcTime: 0 } } });
      return renderHook(() => useProfileSentence(), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider> });
    };
    expect(await repos.analysis.confirmedSentence({ userId: 'user-me' })).toBeNull();
    expect((await render()).result.current).toBeNull();

    await repos.analysis.criteriaFeedback({ feedback: 'yes' });
    const sentence = await repos.analysis.confirmedSentence({ userId: 'user-me' });
    const { result } = await render();
    await waitFor(() => expect(result.current?.on).toBe(false));
    expect((await repos.myProfile.get('user-me')).bio).toBeNull(); // 저절로 안 들어감
    await act(async () => result.current!.set(true));
    await waitFor(() => expect(result.current?.on).toBe(true));
    expect((await repos.myProfile.get('user-me')).bio).toBe(sentence);
    await act(async () => result.current!.set(false));
    await waitFor(() => expect(result.current?.on).toBe(false));
    expect((await repos.myProfile.get('user-me')).bio).toBeNull();
  });

  it('공개 중이면 바로 보인다고 알리고, 빼면 공개도 끔', () => {
    expect(sentenceState({ bio: '옛 문장', show: show(true) }, '새 문장')).toMatchObject({ on: false, sub: expect.stringContaining('바로 보여요') });
    expect(sentencePatch({ show: show(true) }, '새 문장', false)).toEqual({ bio: null, show: { bio: false } });
    expect(sentencePatch({ show: show(false) }, '새 문장', true)).toEqual({ bio: '새 문장' });
  });
});
