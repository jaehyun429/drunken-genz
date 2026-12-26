// ROUTING 4.5 — 화면 정의는 src/navigation/screens.ts 의 'question', 리다이렉트는 src/features/question
import { QuestionStub } from '@/features/question/screens/QuestionStub';

export default function Screen() {
  return <QuestionStub />;
}
