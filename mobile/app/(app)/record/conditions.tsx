// ROUTING 4.3 — 화면 정의는 src/navigation/screens.ts 의 'recordConditions', 동작은 src/features/record
import { RecordStepStub } from '@/features/record/screens/RecordStubs';

export default function Screen() {
  return <RecordStepStub id="recordConditions" step="conditions" />;
}
