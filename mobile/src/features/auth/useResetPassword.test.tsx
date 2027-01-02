// 새 비밀번호 정하기 (01/02) — 가짜 세션으로 링크·입력·실패
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';

import { AppError } from '@/api/AppError';

import { useResetPassword } from './useResetPassword';

let mockParams: { code?: string; error_code?: string } = {};
const mockSession = { session: false, openPasswordResetLink: jest.fn<(c: string) => Promise<void>>(), changePassword: jest.fn<(p: string) => Promise<void>>() };
jest.mock('expo-router', () => ({ router: { replace: jest.fn() }, useLocalSearchParams: () => mockParams }));
jest.mock('@/auth/session', () => ({ useSession: () => mockSession }));

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockParams = { code: 'abc' };
  mockSession.openPasswordResetLink.mockResolvedValue(undefined);
  mockSession.changePassword.mockResolvedValue(undefined);
});

describe('useResetPassword', () => {
  it('링크 확인은 한 번, 두 칸이 같아야 저장하고 홈으로', async () => {
    const { result, rerender } = await renderHook(() => useResetPassword());
    await waitFor(() => expect(result.current.opening).toBe(false));
    await rerender({});
    expect(mockSession.openPasswordResetLink).toHaveBeenCalledTimes(1);
    await act(async () => { result.current.setPassword('abcdef'); result.current.setAgain('abcdeX'); });
    await act(async () => { await result.current.submit(); });
    expect(result.current.problems.again).not.toBeNull();
    expect(mockSession.changePassword).not.toHaveBeenCalled();
    await act(async () => { result.current.setAgain('abcdef'); });
    await act(async () => { await result.current.submit(); });
    expect(mockSession.changePassword).toHaveBeenCalledWith('abcdef');
    expect(router.replace).toHaveBeenCalledWith('/');

    // 앱이 다시 켜지며 같은 링크가 또 와도 만료 안내 대신 홈으로
    jest.clearAllMocks();
    await renderHook(() => useResetPassword());
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(mockSession.openPasswordResetLink).not.toHaveBeenCalled();
  });

  it('만료된 링크(code 없음)·이미 쓴 링크 → 메일 다시 받기, 오프라인 → 같은 링크로 다시', async () => {
    mockParams = { error_code: 'otp_expired' };
    const a = await renderHook(() => useResetPassword());
    expect(a.result.current.linkErrorText).toContain('만료');
    expect(a.result.current.linkAction.label).toBe('메일 다시 받기');
    expect(mockSession.openPasswordResetLink).not.toHaveBeenCalled();

    mockParams = { code: 'abc' };
    mockSession.openPasswordResetLink.mockRejectedValueOnce(new AppError('NETWORK'));
    const b = await renderHook(() => useResetPassword());
    await waitFor(() => expect(b.result.current.linkAction.label).toBe('다시 시도'));
    await act(async () => b.result.current.linkAction.onPress());
    await waitFor(() => expect(b.result.current.linkErrorText).toBeNull());
  });
});
