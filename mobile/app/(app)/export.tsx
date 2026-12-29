// ROUTING 4.7 — 화면 정의는 src/navigation/screens.ts 의 'export' (modal, ?ids=). 로직 useExport · view ExportScreen (EXP-DT)
import { ExportScreen } from '@/features/export/screens/ExportScreen';

export default function Screen() {
  return <ExportScreen />;
}
