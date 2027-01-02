// 계정 → 회원 탈퇴 (SET-01): 지금은 웹 요청 페이지, 서버 API 가 생기면 바로 삭제 뒤 로그아웃
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { repos } from '@/api';
import { createWebAccountRepo } from '@/api/local/account';

import { useAccount } from './useAccount';

const mockSession = { session: true, email: 'a@example.com' as string | null, error: null, signOut: jest.fn<() => Promise<void>>() };
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/auth/session', () => ({ useSession: () => mockSession }));

const openURL = jest.spyOn(Linking, 'openURL');
beforeEach(() => {
  jest.clearAllMocks();
  openURL.mockResolvedValue(undefined);
  mockSession.signOut.mockResolvedValue(undefined);
});

describe('로그인 정보', () => {
  it('로그인한 이메일을 보여줌', async () => {
    const { result } = await renderHook(() => useAccount());
    expect(result.current.email).toBe('a@example.com');
  });
});

describe('계정 삭제', () => {
  it('주소가 없으면 안 보임', async () => {
    repos.account = createWebAccountRepo('');
    const { result } = await renderHook(() => useAccount());
    expect(result.current.canDeleteAccount).toBe(false);
  });

  it('주소가 있으면 요청 페이지를 열고 로그아웃은 안 함. 못 열면 안내', async () => {
    repos.account = createWebAccountRepo('https://a.com/delete');
    const { result } = await renderHook(() => useAccount());
    expect(result.current.canDeleteAccount).toBe(true);
    await act(async () => result.current.deleteAccount());
    expect(openURL).toHaveBeenCalledWith('https://a.com/delete');
    expect(mockSession.signOut).not.toHaveBeenCalled();
    openURL.mockRejectedValueOnce(new Error('no browser'));
    await act(async () => result.current.deleteAccount());
    expect(result.current.error).not.toBeNull();
  });

  it('앱 안에서 바로 삭제되는 구현으로 바꾸면 로그아웃', async () => {
    repos.account = { canDelete: true, deleteAccount: async () => ({ kind: 'deleted' }) };
    const { result } = await renderHook(() => useAccount());
    await act(async () => result.current.deleteAccount());
    expect(openURL).not.toHaveBeenCalled();
    expect(mockSession.signOut).toHaveBeenCalledTimes(1);
  });
});
