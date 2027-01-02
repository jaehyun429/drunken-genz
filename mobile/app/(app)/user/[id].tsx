// ROUTING 4.6 — 화면 정의는 src/navigation/screens.ts 의 'user', 리다이렉트는 src/features/profile
import { UserStub } from '@/features/profile/screens/UserStub';

export default function Screen() {
  return <UserStub />;
}
