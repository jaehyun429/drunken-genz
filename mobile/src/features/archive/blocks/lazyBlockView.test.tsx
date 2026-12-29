// 3D 모듈 불러오기가 실패해도 앱이 죽지 않고 리스트로 (12/29)
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useBlocks3d } from '../useBlocks3d';

import { setBlocksFailure } from './blocks3d';
import { LazyBlockView, createLazyBlockView } from './lazyBlockView';

afterEach(() => {
  setBlocksFailure(null);
  jest.restoreAllMocks();
});

// 보관소와 같은 분기: 3D 를 쓸 수 있으면 3D, 아니면 리스트
function Harness({ View }: { View: ReturnType<typeof createLazyBlockView> }) {
  const b3d = useBlocks3d();
  if (!b3d.available) return <Text>리스트</Text>;
  return <LazyBlockView View={View} items={[]} active onOpen={() => {}} onContinue={() => {}} onUnavailable={b3d.onUnavailable} />;
}

describe('3D 지연 로딩', () => {
  it('3D 모듈 import 가 throw 해도 리스트가 보임 (failure = load)', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = createLazyBlockView(() => Promise.reject(new Error('three.cjs: process.emitWarning is not a function')));
    await render(<Harness View={Broken} />);
    await waitFor(() => expect(screen.getByText('리스트')).toBeTruthy());
  });

  it('불러오기가 되면 3D 보기를 그림', async () => {
    const Fine = createLazyBlockView(() => Promise.resolve({ default: () => <Text>3D 보기</Text> }));
    await render(<Harness View={Fine} />);
    await waitFor(() => expect(screen.getByText('3D 보기')).toBeTruthy());
  });
});
