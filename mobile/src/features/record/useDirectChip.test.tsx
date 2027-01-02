// 칩 직접 입력 (REC-04a-①, 12/28): 2~12자, 연락처면 막음, 검사 서버가 실패하면 막지 않고 추가
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import { AppError, repos } from '@/api';

import { DIRECT_CHIP_CONTACT_TEXT, directChipProblem, useDirectChip } from './useDirectChip';

afterEach(() => {
  jest.restoreAllMocks();
});

async function run(text: string) {
  const onAdd = jest.fn<(chip: string) => void>();
  const { result } = await renderHook(() => useDirectChip(onAdd));
  await act(async () => result.current.setText(text));
  let added = false;
  await act(async () => {
    added = await result.current.submit();
  });
  return { onAdd, added, problem: result.current.problem };
}

describe('칩 직접 입력', () => {
  it('길이 2~12자', () => {
    expect(directChipProblem('가')).not.toBeNull();
    expect(directChipProblem(' 가나 ')).toBeNull();
    expect(directChipProblem('가'.repeat(12))).toBeNull();
    expect(directChipProblem('가'.repeat(13))).not.toBeNull();
  });

  it('연락처가 있으면 추가 안 함', async () => {
    jest.spyOn(repos.pii, 'check').mockResolvedValue({ found: [{ type: 'phone', span: [0, 11] }], cleaned: '' });
    const r = await run('01012345678'); // 11자 (길이는 통과)
    expect(r.added).toBe(false);
    expect(r.onAdd).not.toHaveBeenCalled();
    expect(r.problem).toBe(DIRECT_CHIP_CONTACT_TEXT);
  });

  it('검사 서버 실패·시간 초과면 막지 않고 추가', async () => {
    jest.spyOn(repos.pii, 'check').mockRejectedValue(new AppError('NETWORK', 'timeout', { details: { timeout: true } }));
    const r = await run('부스 꾸미기');
    expect(r.added).toBe(true);
    expect(r.onAdd).toHaveBeenCalledWith('부스 꾸미기');
  });

  it('짧으면 서버를 부르지 않음', async () => {
    const spy = jest.spyOn(repos.pii, 'check');
    const r = await run('가');
    expect(r.added).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });
});
