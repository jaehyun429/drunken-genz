// Supabase 클라이언트 (P2-T2): 만드는 조건, 결과 → AppError. 실제 네트워크는 안 부른다
import { describe, expect, it, jest } from '@jest/globals';

import { parseSessionMode } from '@/auth/sessionMode';

import { createDbClient, dbConfigProblem, unwrapDb, unwrapDbMaybe } from './supabase';

// 세션 저장소는 패키지가 주는 테스트용 가짜로
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const config = { url: 'https://example.supabase.co', anonKey: 'sb_publishable_test' };

describe('EXPO_PUBLIC_DEV_SESSION', () => {
  it('real 만 진짜, 0·1·no-profile 은 가짜, 비었거나 모르는 값은 1', () => {
    expect(parseSessionMode('real')).toEqual({ kind: 'real' });
    expect(parseSessionMode('no-profile')).toEqual({ kind: 'fake', fake: 'no-profile' });
    expect(parseSessionMode(undefined)).toEqual({ kind: 'fake', fake: '1' });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(parseSessionMode('REAL')).toEqual({ kind: 'fake', fake: '1' });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('EXPO_PUBLIC_DEV_SESSION = "REAL"'));
    warn.mockRestore();
  });
});

describe('클라이언트를 만드는 조건', () => {
  it('real + URL·키가 있어야 만든다', () => {
    expect(dbConfigProblem({ kind: 'real' }, config)).toBeNull();
    expect(dbConfigProblem({ kind: 'fake', fake: '1' }, config)).toContain('가짜 세션');
    expect(dbConfigProblem({ kind: 'real' }, { url: '', anonKey: 'k' })).toContain('비어 있음');
  });

  it('만들기만 해서는 네트워크를 부르지 않음', () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const db = createDbClient(config);
    expect(typeof db.from).toBe('function');
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe('결과 → 데이터 또는 AppError', () => {
  it('에러는 fromDbError 로', () => {
    expect(() => unwrapDb({ data: null, error: { code: '42501', message: 'permission denied' } })).toThrow(
      expect.objectContaining({ code: 'FORBIDDEN' }),
    );
    expect(() => unwrapDb({ data: null, error: { code: 'P0001', message: 'QUESTION_SAVE_LIMIT' } })).toThrow(
      expect.objectContaining({ code: 'QUESTION_SAVE_LIMIT' }),
    );
  });

  it('행이 없을 때: unwrapDb 는 NOT_FOUND, unwrapDbMaybe 는 null', () => {
    expect(() => unwrapDb({ data: null, error: null })).toThrow(expect.objectContaining({ code: 'NOT_FOUND' }));
    expect(unwrapDbMaybe({ data: null, error: null })).toBeNull();
    expect(unwrapDb({ data: [1, 2], error: null })).toEqual([1, 2]);
  });
});
