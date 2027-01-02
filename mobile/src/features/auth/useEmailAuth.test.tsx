// 가입 약관 동의 (01/02) — 체크해야 가입 버튼이 켜지고, 로그인·재설정에는 영향 없음
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import { useEmailAuth } from './useEmailAuth';

const mockSession = { signInWithEmail: jest.fn<() => Promise<void>>(), signUpWithEmail: jest.fn<() => Promise<string>>(), requestPasswordReset: jest.fn<() => Promise<void>>() };
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({}) }));
jest.mock('@/auth/session', () => ({ useSession: () => mockSession }));

beforeEach(() => {
  jest.clearAllMocks();
  mockSession.signInWithEmail.mockResolvedValue(undefined);
  mockSession.signUpWithEmail.mockResolvedValue('checkEmail');
});

const fill = async (r: { current: ReturnType<typeof useEmailAuth> }) =>
  act(async () => {
    r.current.setEmail('a@b.com');
    r.current.setPassword('abcdef12');
  });

describe('useEmailAuth 약관 동의', () => {
  it('가입: 동의 전엔 버튼이 꺼지고 키보드로 보내도 안 감 → 동의하면 가입', async () => {
    const { result } = await renderHook(() => useEmailAuth());
    await act(async () => result.current.switchMode());
    await fill(result);
    expect(result.current.buttonDisabled).toBe(true);
    await act(async () => result.current.submit());
    expect(mockSession.signUpWithEmail).not.toHaveBeenCalled();
    await act(async () => result.current.toggleAgreed());
    expect(result.current.buttonDisabled).toBe(false);
    await act(async () => result.current.submit());
    expect(mockSession.signUpWithEmail).toHaveBeenCalledTimes(1);
  });

  it('로그인은 동의와 상관없고, 화면을 바꾸면 동의가 풀림', async () => {
    const { result } = await renderHook(() => useEmailAuth());
    await fill(result);
    expect(result.current.buttonDisabled).toBe(false);
    await act(async () => result.current.submit());
    expect(mockSession.signInWithEmail).toHaveBeenCalledTimes(1);
    await act(async () => result.current.switchMode());
    await act(async () => result.current.toggleAgreed());
    await act(async () => result.current.switchMode());
    await act(async () => result.current.switchMode());
    expect(result.current.agreed).toBe(false);
  });
});
