// ROUTING 4.3 — 화면 정의는 src/navigation/screens.ts 의 'recordConditions', 동작은 src/features/record
import { RecordStepScreen } from '@/features/record/screens/RecordStepScreen';

export default function Screen() {
  return <RecordStepScreen id="recordConditions" step="conditions" />;
}
