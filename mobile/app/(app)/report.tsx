// ROUTING 4.6 — 화면 정의는 src/navigation/screens.ts 의 'report' (sheet, ?targetType=qa_question|qa_answer&targetId=). 로직 useReportForm · view ReportScreen (QA-05)
import { ReportScreen } from '@/features/qa/screens/ReportScreen';

export default function Screen() {
  return <ReportScreen />;
}
