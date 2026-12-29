// ROUTING 4장 — 화면 정의는 src/navigation/screens.ts 의 'devLab3d'. 실험 내용은 src/three/lab/ 에서
// 3D 모듈은 이 화면을 열 때만 불러온다 (12/29 — 라우트 파일은 앱 시작 때 평가되므로, 3D 가 고장 나도 앱 전체가 죽지 않게)
import { Component, Suspense, lazy, type ReactNode } from 'react';
import { Text } from 'react-native';

import { ScreenStub } from '@/navigation/ScreenStub';

const Lab3d = lazy(() => import('@/three/lab').then((m) => ({ default: m.Lab3d })));

class LoadBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: unknown) {
    return { error: String(error) };
  }
  render() {
    return this.state.error ? <Text>3D 실험실을 불러오지 못했어요: {this.state.error}</Text> : this.props.children;
  }
}

export default function Screen() {
  return (
    <ScreenStub
      id="devLab3d"
      extra={
        <LoadBoundary>
          <Suspense fallback={<Text>3D 불러오는 중…</Text>}>
            <Lab3d />
          </Suspense>
        </LoadBoundary>
      }
    />
  );
}
