// 도움이 됐어요 = 담기 (POL-36): 누르기·이유·취소·바꾸기, 내 카드 막기, 서버가 없을 때
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { repos } from '@/api';
import { createMockRepos, setMockDelay } from '@/api/mock';
import { createNotReadyCardHelpRepo } from '@/api/real/notReady';
import { HELPFUL_CHIPS, REACTION_HELPFUL, REACTION_LESS } from '@/constants/choices';
import { toArchiveSection } from '@/features/archive/useArchive';
import { useReachScreen } from '@/features/reach/useReach';

import { useCardDetail, useHelpedCards } from './hooks';
import { useCardHelpForm } from './useCardHelpForm';
import { useCardReaction } from './useCardReaction';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }, useLocalSearchParams: () => ({ id: mockId, experienceId: mockExperienceId }) }));
jest.mock('@/auth/session', () => ({ useSession: () => ({ userId: 'user-me' }), DEV_USER_ID: 'user-me' }));
let mockId = 'card-1';
let mockExperienceId: string | undefined;

// 카드 상세를 받은 뒤의 반응 훅 (화면처럼 상세가 온 다음에만 그린다)
const render = async <T,>(hook: () => T) => {
  const qc = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false }, mutations: { gcTime: 0 } } });
  return renderHook(hook, { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider> });
};
const renderReaction = async () => {
  const first = await repos.cards.detail(mockId);
  return render(() => {
    const detail = useCardDetail(mockId);
    return useCardReaction(mockId, detail.data ?? first);
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  setMockDelay(0);
  mockId = 'card-1';
  Object.assign(repos, createMockRepos());
});

describe('카드 도움이 됐어요', () => {
  it('누르면 반응 + 담기 → 이유 시트, 다시 누르면 확인 뒤 다 지워짐', async () => {
    const { result } = await renderReaction();
    await act(async () => result.current.press(REACTION_HELPFUL));
    await waitFor(() => expect(result.current.helped).toBe(true));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/card/[id]/helpful', params: { id: 'card-1' } });
    await repos.cardHelp.setReason('card-1', { chip: HELPFUL_CHIPS[0], text: null });
    expect((await repos.cardHelp.list()).items).toMatchObject([{ card: { id: 'card-1' }, reason: { chip: HELPFUL_CHIPS[0] } }]);

    await act(async () => result.current.press(REACTION_HELPFUL));
    expect(result.current.confirm).toBe('cancel');
    expect((await repos.cardHelp.list()).items).toHaveLength(1); // 확인 전에는 그대로
    await act(async () => result.current.confirmYes());
    await waitFor(() => expect(result.current.helped).toBe(false));
    expect((await repos.cardHelp.list()).items).toEqual([]);
    expect(await repos.cardHelp.reason('card-1')).toBeNull();
    expect((await repos.cards.detail('card-1')).myReaction).toBeNull();
  });

  it('관련성이 부족해요: 담지 않음. 담은 카드에서 바꾸면 먼저 묻고 담기도 지워짐', async () => {
    const { result } = await renderReaction();
    await act(async () => result.current.press(REACTION_LESS));
    await act(async () => result.current.less.send());
    await waitFor(() => expect(result.current.less.sent).toBe(true));
    expect((await repos.cardHelp.list()).items).toEqual([]);

    await act(async () => result.current.press(REACTION_HELPFUL));
    await waitFor(() => expect(result.current.helped).toBe(true));
    await act(async () => result.current.press(REACTION_LESS));
    expect(result.current.confirm).toBe('switch');
    await act(async () => result.current.confirmYes());
    await act(async () => result.current.less.send());
    await waitFor(() => expect(result.current.helped).toBe(false));
    expect((await repos.cardHelp.list()).items).toEqual([]);
  });

  it('내 카드에는 안 눌림 (앱·저장소 둘 다)', async () => {
    mockId = 'exp-1';
    const { result } = await renderReaction();
    await act(async () => result.current.press(REACTION_HELPFUL));
    expect(result.current.helped).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
    await expect(repos.cardHelp.mark('exp-1')).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('서버가 없으면 반응만 보내고 시트·취소 확인은 안 엶', async () => {
    repos.cardHelp = createNotReadyCardHelpRepo();
    const { result } = await renderReaction();
    await act(async () => result.current.press(REACTION_HELPFUL));
    await waitFor(() => expect(result.current.helped).toBe(true));
    await act(async () => result.current.press(REACTION_HELPFUL));
    expect([result.current.confirm, result.current.canAddReason]).toEqual([null, false]);
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('이유 시트 (QA-03a)', () => {
  it('먼저 눌러야 하고, 한 번 남기면 다시 못 남김', async () => {
    const before = await render(() => useCardHelpForm());
    await waitFor(() => expect(before.result.current.blocked).toContain('먼저'));

    await repos.cardHelp.mark('card-1');
    const { result } = await render(() => useCardHelpForm());
    await waitFor(() => expect([result.current.loading, result.current.blocked]).toEqual([false, null]));
    expect(result.current.canSubmit).toBe(false);
    await act(async () => result.current.pick('기타'));
    expect(result.current.canSubmit).toBe(false); // 기타는 글 필수
    await act(async () => result.current.setText('순서가 도움이 됐어요'));
    await act(async () => { result.current.submit(); });
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(await repos.cardHelp.reason('card-1')).toEqual({ chip: '기타', text: '순서가 도움이 됐어요' });
    await waitFor(() => expect(result.current.blocked).toContain('이미'));
  });

  it('서버가 없으면 준비 중', async () => {
    repos.cardHelp = createNotReadyCardHelpRepo();
    expect((await render(() => useCardHelpForm())).result.current.blocked).toContain('준비 중');
  });
});

describe('도움이 된 경험 목록 (ARC-03)', () => {
  it('최근에 누른 순, 서버가 없으면 부르지 않음', async () => {
    await repos.cardHelp.mark('card-1');
    await repos.cardHelp.mark('card-2');
    const { result } = await render(() => useHelpedCards());
    await waitFor(() => expect(result.current.data?.pages[0].items.map((h) => h.card.id)).toEqual(['card-2', 'card-1']));
    repos.cardHelp = createNotReadyCardHelpRepo();
    expect((await render(() => useHelpedCards())).result.current.fetchStatus).toBe('idle');
  });

  it('?section= 모르는 값은 내 경험', () => {
    expect(['helpful', 'questions', 'x', undefined].map(toArchiveSection)).toEqual(['helpful', 'questions', 'experiences', 'experiences']);
  });
});

describe('닿은 곳 (VAL-01)', () => {
  it('화면: 전체 / 카드 하나 / 내 카드가 아님 / 서버 없음', async () => {
    mockExperienceId = undefined;
    const all = await render(() => useReachScreen());
    await waitFor(() => expect(all.result.current.reasons).toHaveLength(4));
    mockExperienceId = 'exp-1';
    const one = await render(() => useReachScreen());
    await waitFor(() => expect([one.result.current.single, one.result.current.reasons.length]).toEqual([true, 3]));
    mockExperienceId = 'card-1';
    const other = await render(() => useReachScreen());
    await waitFor(() => expect(other.result.current.notMine).toBe(true));
    repos.cardHelp = createNotReadyCardHelpRepo();
    const none = await render(() => useReachScreen());
    expect([none.result.current.ready, none.result.current.loading, none.result.current.error]).toEqual([false, false, null]);
  });

  it('전체·카드 하나·남의 카드', async () => {
    const all = await repos.cardHelp.reach();
    const one = await repos.cardHelp.reach({ experienceId: 'exp-1' });
    expect(all.helpedCount).toBeGreaterThan(one.helpedCount);
    expect(one.reasons.items.every((r) => r.experienceId === 'exp-1')).toBe(true);
    expect(one.frequent).toEqual([HELPFUL_CHIPS[1]]);
    expect((await repos.cardHelp.reach({ experienceId: 'exp-2' })).frequent).toEqual([]); // 이유 3개 미만
    await expect(repos.cardHelp.reach({ experienceId: 'card-1' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
