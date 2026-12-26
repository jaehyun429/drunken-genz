// 분석 stub + 훅 응답 (ROADMAP P2). 지금은 mock 저장소
import { QueryDump } from '@/navigation/QueryDump';
import { ScreenStub } from '@/navigation/ScreenStub';

import { useAnalysis } from '../hooks';

export function AnalysisStub() {
  const analysis = useAnalysis();
  return <ScreenStub id="analysis" extra={<QueryDump title="POST /analysis (mock)" query={analysis} />} />;
}
