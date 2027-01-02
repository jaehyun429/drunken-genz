// 계정(SET-01) · 탈퇴 확인(SET-01a): 지금은 웹 요청 페이지, 서버 API 가 생기면 바로 삭제 뒤 로그아웃
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Linking } from 'react-native';

import { repos } from '@/api';
import { createWebAccountRepo } from '@/api/local/account';

import { useAccount } from './useAccount';
import { useDeleteAccount } from './useDeleteAccount';

const mockSession = { session: true, email: 'a@example.com' as string | null, error: null, signOut: jest.fn<() => Promise<void>>() };
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/auth/session', () => ({ useSession: () => mockSession }));

const openURL = jest.spyOn(Linking, 'openURL');
beforeEach(() => {
  jest.clearAllMocks();
  openURL.mockResolvedValue(undefined);
  mockSession.signOut.mockResolvedValue(undefined);
});

describe('계정', () => {
  it('로그인한 이메일, 탈퇴 줄은 주소가 있을 때만', async () => {
    repos.account = createWebAccountRepo('');
    const { result, rerender } = await renderHook(() => useAccount());
    expect(result.current).toMatchObject({ email: 'a@example.com', canDeleteAccount: false });
    repos.account = createWebAccountRepo('https://a.com/delete');
    await rerender(undefined);
    expect(result.current.canDeleteAccount).toBe(true);
    result.current.openDelete();
    expect(router.push).toHaveBeenCalledWith('/settings/account/delete');
  });
});

describe('탈퇴 확인', () => {
  it('주소가 없으면 바로 들어와도 못 씀', async () => {
    repos.account = createWebAccountRepo('');
    const { result } = await renderHook(() => useDeleteAccount());
    expect(result.current.available).toBe(false);
  });

  it('주소가 있으면 요청 페이지를 열고 로그아웃은 안 함. 못 열면 안내', async () => {
    repos.account = createWebAccountRepo('https://a.com/delete');
    const { result } = await renderHook(() => useDeleteAccount());
    expect(result.current).toMatchObject({ available: true, opensWeb: true });
    await act(async () => result.current.deleteAccount());
    expect(openURL).toHaveBeenCalledWith('https://a.com/delete');
    expect(mockSession.signOut).not.toHaveBeenCalled();
    openURL.mockRejectedValueOnce(new Error('no browser'));
    await act(async () => result.current.deleteAccount());
    expect(result.current.error).not.toBeNull();
  });

  it('앱 안에서 바로 삭제되는 구현으로 바꾸면 로그아웃, 실패하면 로그아웃 안 함', async () => {
    repos.account = { canDelete: true, opensWeb: false, deleteAccount: async () => ({ kind: 'deleted' }) };
    const { result } = await renderHook(() => useDeleteAccount());
    await act(async () => result.current.deleteAccount());
    expect(openURL).not.toHaveBeenCalled();
    expect(mockSession.signOut).toHaveBeenCalledTimes(1);
    repos.account = { canDelete: true, opensWeb: false, deleteAccount: async () => Promise.reject(new Error('x')) };
    await act(async () => result.current.deleteAccount());
    expect(mockSession.signOut).toHaveBeenCalledTimes(1);
    expect(result.current.error).not.toBeNull();
  });
});
