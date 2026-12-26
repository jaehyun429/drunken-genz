// ROUTING 4장 — 화면 정의는 src/navigation/screens.ts 의 'devLab3d'. 실험 내용은 src/three/lab/ 에서
import { ScreenStub } from '@/navigation/ScreenStub';
import { Lab3d } from '@/three/lab';

export default function Screen() {
  return <ScreenStub id="devLab3d" extra={<Lab3d />} />;
}
