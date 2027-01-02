// 신고 대상 (01/02): 진짜 저장소는 카드·사용자·AI 질문을 서버로 보내지 않고 '준비 중'
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { repos } from '@/api';
import { createRealReportRepo } from '@/api/real/qa';
import { REPORT_REASONS } from '@/constants/choices';
import { REPORT_TARGET_TYPES, type ReportTarget } from '@/models';

import { useReportForm } from './useReportForm';

let mockParams: { targetType?: string; targetId?: string } = {};
jest.mock('expo-router', () => ({ router: { back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn(), canGoBack: () => true }, useLocalSearchParams: () => mockParams }));

const mockRepo = repos.reports;
const POST = jest.fn();
const realRepo = createRealReportRepo({ POST } as unknown as Parameters<typeof createRealReportRepo>[0]);
const render = (targetType: string, targetId = 'card-1') => {
  mockParams = { targetType, targetId };
  const qc = new QueryClient({ defaultOptions: { mutations: { gcTime: 0 } } });
  return renderHook(() => useReportForm(), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider> });
};

beforeEach(() => {
  jest.clearAllMocks();
  repos.reports = mockRepo;
});

describe('useReportForm', () => {
  it('real: 카드·사용자·AI 질문은 준비 중이고 보낼 수 없음, Q&A 는 그대로', async () => {
    repos.reports = realRepo;
    for (const t of REPORT_TARGET_TYPES) {
      const { result } = await render(t);
      await act(async () => result.current.pick(REPORT_REASONS[0]));
      const isQa = t.startsWith('qa_');
      expect([t, result.current.notice === null, result.current.canSubmit]).toEqual([t, isQa, isQa]);
    }
  });

  it('real 저장소에 직접 넣어도 서버로 안 나감 (질문 신고로 잘못 바뀌지 않게)', async () => {
    for (const targetType of ['card', 'user', 'ai_question'] as ReportTarget[])
      await expect(realRepo.report({ targetType, targetId: 'x', reason: REPORT_REASONS[0], note: null, block: false })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(POST).not.toHaveBeenCalled();
  });

  it('모르는 대상은 안내만, AI 질문은 차단 칸 없음, 카드는 신고 뒤 탐색으로', async () => {
    expect((await render('nope')).result.current.notice).not.toBeNull();
    expect((await render('ai_question', 'q-1')).result.current.canBlock).toBe(false);
    const { result } = await render('card');
    await act(async () => result.current.pick(REPORT_REASONS[0]));
    await act(async () => { result.current.submit(); });
    await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith('/explore'));
  });
});
