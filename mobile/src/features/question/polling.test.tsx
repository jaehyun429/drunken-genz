// 질문 다시 읽기 (P2-T6): 준비 중이면 3초마다, 2분 넘으면 그만 + "아직 준비 중이에요", 다시 만들기 뒤 2분을 새로
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { repos } from '@/api';
import { setMockDelay, setMockQuestionScenario } from '@/api/mock';
import { createQueryClient } from '@/api/queryClient';
import { QUESTION_POLL_INTERVAL_MS, QUESTION_POLL_MAX_MS } from '@/constants/limits';

import { useExperienceQuestions } from './hooks';

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
}));
jest.mock('@/auth/session', () => ({ useSession: () => ({ userId: 'user-me', mode: 'fake' }) }));

const client = createQueryClient();
const Wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

beforeEach(() => {
  jest.useFakeTimers();
  setMockDelay(0);
});
afterEach(() => {
  client.clear();
  jest.useRealTimers();
});

async function tick(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

describe('useExperienceQuestions 다시 읽기', () => {
  it('pending 에 멈추면 3초마다 읽다가 2분 넘으면 그만, 상태는 slow', async () => {
    setMockQuestionScenario('pendingStuck');
    const spy = jest.spyOn(repos.myQuestions, 'forExperience');
    const { result } = await renderHook(() => useExperienceQuestions('exp-1'), { wrapper: Wrapper });
    await tick(0);
    expect(result.current.state?.kind).toBe('preparing');
    const first = spy.mock.calls.length;
    await tick(QUESTION_POLL_INTERVAL_MS * 3);
    expect(spy.mock.calls.length).toBeGreaterThanOrEqual(first + 3);
    await tick(QUESTION_POLL_MAX_MS);
    expect(result.current.state?.kind).toBe('slow');
    const stopped = spy.mock.calls.length;
    await tick(QUESTION_POLL_INTERVAL_MS * 5);
    expect(spy.mock.calls.length).toBe(stopped);
    // 다시 만들기가 받아진 뒤처럼 → 2분을 새로, 다시 준비 중
    await act(async () => result.current.restartPolling());
    expect(result.current.state?.kind).toBe('preparing');
    await tick(QUESTION_POLL_INTERVAL_MS);
    expect(spy.mock.calls.length).toBeGreaterThan(stopped);
    spy.mockRestore();
  });

  it('done 이면 다시 읽지 않음', async () => {
    setMockQuestionScenario('done');
    const spy = jest.spyOn(repos.myQuestions, 'forExperience');
    const { result } = await renderHook(() => useExperienceQuestions('exp-1'), { wrapper: Wrapper });
    await tick(0);
    expect(result.current.state?.kind).toBe('done');
    const n = spy.mock.calls.length;
    await tick(QUESTION_POLL_INTERVAL_MS * 5);
    expect(spy.mock.calls.length).toBe(n);
    spy.mockRestore();
  });
});
