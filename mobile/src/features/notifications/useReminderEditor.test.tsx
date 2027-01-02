// 활동별 리마인드 시트 (NOTI-02a): 켬/끔 토글 + 저장
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { repos } from '@/api';
import type { MyExperience, NotificationSettings, Reminder } from '@/models';

import { useReminderEditor } from './useReminderEditor';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/auth/session', () => ({ useSession: () => ({ userId: 'u' }) }));
const mockAsk = jest.fn(async () => 'denied' as const);
jest.mock('./permission', () => ({ askPushPermissionOnce: () => mockAsk(), openPhoneSettings: jest.fn(), usePushPermission: () => ({ status: 'granted', setStatus: jest.fn(), refresh: jest.fn() }) }));

const NINE: Reminder = { days: [4], time: '21:00' };
const settings = (reminders: NotificationSettings['reminders']): NotificationSettings => ({ pushEnabled: true, types: {}, reminders, updatedAt: null });
const write = jest.spyOn(repos.settings, 'setReminder');

// 기록한 때 = 2026-12-27(일) 21:00 KST
async function open(reminders: NotificationSettings['reminders']) {
  jest.spyOn(repos.settings, 'get').mockResolvedValue(settings(reminders));
  jest.spyOn(repos.archive, 'getMine').mockResolvedValue({ id: 'e', activityName: '튜터링', status: 'in_progress', createdAt: '2026-12-27T12:00:00Z' } as MyExperience);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  const h = await renderHook(() => useReminderEditor('e'), { wrapper });
  await waitFor(() => expect(h.result.current.loading).toBe(false));
  return h.result;
}

beforeEach(() => {
  jest.clearAllMocks();
  write.mockImplementation(async ({ reminder }) => settings(reminder ? { e: reminder } : {}));
});

describe('활동별 리마인드 시트', () => {
  it('안 받는 활동: 끔 + 처음 기록한 요일·시각. 그대로 저장하면 아무것도 안 쓰고 닫힘', async () => {
    const r = await open({});
    expect(r.current).toMatchObject({ on: false, days: [0], time: '21:00', timeText: '오후 9:00' });
    const close = jest.fn();
    await act(async () => r.current.save(close));
    expect(write).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('요일을 누르면 같이 켜지고, 권한을 거부해도 저장하고 닫힘', async () => {
    const r = await open({});
    await act(async () => r.current.toggleDay(4));
    expect(r.current).toMatchObject({ on: true, days: [0, 4] });
    const close = jest.fn();
    await act(async () => r.current.save(close));
    expect(mockAsk).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith({ userId: 'u', experienceId: 'e', reminder: { days: [0, 4], time: '21:00' } });
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('받던 활동을 끄고 저장하면 이 활동만 지움 (권한은 안 물음)', async () => {
    const r = await open({ e: NINE });
    expect(r.current.on).toBe(true);
    await act(async () => r.current.setOn(false));
    await act(async () => r.current.save(jest.fn()));
    expect(write).toHaveBeenCalledWith({ userId: 'u', experienceId: 'e', reminder: null });
    expect(mockAsk).not.toHaveBeenCalled();
  });

  it('켠 채로 요일이 없으면 저장 안 됨, 저장 실패면 안 닫힘', async () => {
    const r = await open({ e: NINE });
    const close = jest.fn();
    await act(async () => r.current.toggleDay(4));
    expect(r.current.problem).toMatch('요일');
    await act(async () => r.current.save(close));
    expect(write).not.toHaveBeenCalled();
    await act(async () => r.current.toggleDay(1));
    write.mockRejectedValue(new Error('x'));
    await act(async () => r.current.save(close));
    await waitFor(() => expect(r.current.saveError).not.toBeNull());
    expect(close).not.toHaveBeenCalled();
  });
});
