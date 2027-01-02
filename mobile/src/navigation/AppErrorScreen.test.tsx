// 앱 전체 에러 화면 — 진짜 라우터로 화면을 깨뜨려 본다 (01/02)
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Stack } from 'expo-router';
import { Text } from 'react-native';

import { AppErrorScreen } from './AppErrorScreen';

const g = globalThis as unknown as { __DEV__: boolean };
let broken = true;
function Broken() {
  if (broken) throw new Error('내부 에러 글자');
  return <Text>돌아왔어요</Text>;
}
const Layout = () => (
  <>
    <Text>레이아웃</Text>
    <Stack />
  </>
);

beforeEach(() => {
  broken = true;
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  g.__DEV__ = true;
  jest.restoreAllMocks();
});

describe('AppErrorScreen', () => {
  it('화면이 깨지면 그 화면만 바뀌고 레이아웃은 남음, 다시 시도하면 돌아옴', async () => {
    await renderRouter({ _layout: { default: Layout, unstable_settings: { screenErrorBoundary: AppErrorScreen } } as never, index: Broken });
    expect(screen.getByText('문제가 생겼어요')).toBeTruthy();
    expect(screen.getByText('레이아웃')).toBeTruthy();
    expect(screen.getByText(/내부 에러 글자/)).toBeTruthy(); // 개발 빌드
    broken = false;
    await fireEvent.press(screen.getByText('다시 시도'));
    await waitFor(() => expect(screen.getByText('돌아왔어요')).toBeTruthy());
  });

  it('레이아웃이 깨져도 에러 화면, 배포 빌드에서는 에러 내용이 안 보임', async () => {
    g.__DEV__ = false;
    await renderRouter({ _layout: { default: Broken, ErrorBoundary: AppErrorScreen } as never, index: () => null });
    expect(screen.getByText('문제가 생겼어요')).toBeTruthy();
    expect(screen.queryByText(/내부 에러 글자/)).toBeNull();
  });
});
