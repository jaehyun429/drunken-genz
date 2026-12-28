// ROUTING 4장 — 화면 정의는 src/navigation/screens.ts 의 'home'. 홈은 아직 stub, 분석 카드만 진짜 (12/28)
import { AnalysisCard } from '@/features/analysis/screens/AnalysisCard';
import { ScreenStub } from '@/navigation/ScreenStub';

export default function Screen() {
  return <ScreenStub id="home" extra={<AnalysisCard />} />;
}
