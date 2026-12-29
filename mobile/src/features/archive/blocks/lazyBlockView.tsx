// 3D 보기 지연 로딩 (12/29) — 3D 모듈(three·r3f)은 보관소 3D 보기일 때만 불러온다.
// 불러오기 단계 에러(모듈 평가 중 throw·번들 실패)는 캔버스 에러 경계·onUnavailable 이 못 잡으므로 여기서 잡아 같은 길로 → 리스트
// 앱 시작 때 3D 가 고장 나도 앱 전체가 죽지 않게 하는 곳
import { Component, Suspense, lazy, type ComponentProps, type ComponentType, type ReactNode } from 'react';
import { Text } from 'react-native';

import type { BlockSceneFailure } from '@/three/lite';

import type { BlockView } from './BlockView';

export type BlockViewProps = ComponentProps<typeof BlockView>;
type Loader = () => Promise<{ default: ComponentType<BlockViewProps> }>;

const loadBlockView: Loader = () => import('./BlockView').then((m) => ({ default: m.BlockView }));

export function createLazyBlockView(load: Loader = loadBlockView) {
  return lazy(load);
}

const DefaultLazyBlockView = createLazyBlockView();

class LoadBoundary extends Component<{ onFail: (error: unknown) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onFail(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// View = 테스트에서 일부러 실패하는 loader 로 만든 것을 넣을 때
export function LazyBlockView({ View = DefaultLazyBlockView, ...props }: BlockViewProps & { View?: ComponentType<BlockViewProps> }) {
  const fail = (reason: BlockSceneFailure) => props.onUnavailable?.(reason);
  return (
    <LoadBoundary
      onFail={(error) => {
        if (__DEV__) console.warn('[3D] 3D 보기를 불러오지 못함 → 리스트', error);
        fail('load');
      }}
    >
      <Suspense fallback={<Text style={{ textAlign: 'center', marginTop: 200, color: '#777' }}>3D 불러오는 중…</Text>}>
        <View {...props} />
      </Suspense>
    </LoadBoundary>
  );
}
