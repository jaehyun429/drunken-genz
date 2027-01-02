// TanStack Query 기반 (P2): 다시 시도 규칙, 무한 목록, 에러가 그대로 오는지, 쓰기 뒤 무효화
import { afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import type { QueryClient } from '@tanstack/react-query';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useCardDetail, useCardList, useReact } from '@/features/cards/hooks';
import { useRelated } from '@/features/question/hooks';

import { AppError } from './AppError';
import { setMockDelay } from './mock';
import { createQueryClient, shouldRetry } from './queryClient';

beforeAll(() => setMockDelay(0));

// 캐시 정리 타이머(gcTime 기본 5분)가 남으면 jest 가 안 끝난다 → 테스트에선 끄고 끝날 때 비운다
const clients: QueryClient[] = [];
afterEach(() => {
  clients.splice(0).forEach((c) => c.clear());
});

function wrapper() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, gcTime: Infinity } });
  clients.push(client);
  const Wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, Wrapper };
}

describe('다시 시도 규칙', () => {
  it('NETWORK 만 2번까지, 나머지는 바로 에러', () => {
    expect(shouldRetry(0, new AppError('NETWORK'))).toBe(true);
    expect(shouldRetry(2, new AppError('NETWORK'))).toBe(false);
    expect(shouldRetry(0, new AppError('NOT_FOUND'))).toBe(false);
    expect(shouldRetry(0, new AppError('AI_UNAVAILABLE'))).toBe(false);
    expect(shouldRetry(0, new Error('plain'))).toBe(false);
    // 시간 초과는 다시 시도 안 함 (P6 — 또 15초 기다림)
    expect(shouldRetry(0, new AppError('NETWORK', '', { details: { timeout: true } }))).toBe(false);
  });
});

describe('훅 (mock 저장소 위)', () => {
  it('카드 목록: 다음 쪽까지 받고 끝', async () => {
    const { Wrapper } = wrapper();
    const { result } = await renderHook(() => useCardList(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);
    await act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(result.current.data?.pages.flatMap((p) => p.items.map((c) => c.id))).toEqual(['card-1', 'card-2', 'card-3']);
    expect(result.current.hasNextPage).toBe(false);
  });

  it('없는 카드: 다시 시도 없이 AppError NOT_FOUND', async () => {
    const { Wrapper } = wrapper();
    const { result } = await renderHook(() => useCardDetail('nope'), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ code: 'NOT_FOUND' });
    expect(result.current.failureCount).toBe(1);
  });

  it('id 가 없으면 부르지 않음', async () => {
    const { Wrapper } = wrapper();
    const { result } = await renderHook(() => useCardDetail(undefined), { wrapper: Wrapper });
    expect(result.current.fetchStatus).toBe('idle');
  });

  it('반응을 남기면 카드 상세를 다시 받아 내 반응이 보임', async () => {
    const { Wrapper } = wrapper();
    const { result } = await renderHook(() => ({ detail: useCardDetail('card-2'), react: useReact('card-2') }), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.detail.isSuccess).toBe(true));
    expect(result.current.detail.data?.myReaction).toBeNull();
    await act(() => result.current.react.mutateAsync({ chip: '다른 상황이었어' }));
    await waitFor(() => expect(result.current.detail.data?.myReaction?.chip).toBe('다른 상황이었어'));
  });

  it('관련 경험 0개', async () => {
    const { Wrapper } = wrapper();
    const { result } = await renderHook(() => useRelated({ questionId: 'q-empty' }), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.pages[0].items).toEqual([]);
  });
});
