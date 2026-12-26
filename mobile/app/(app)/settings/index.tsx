// ROUTING 4장 — 화면 정의는 src/navigation/screens.ts 의 'settings'. 세션 상태·로그인/로그아웃 버튼은 SessionPanel (P2-T3)
import { SessionPanel } from '@/auth/SessionPanel';
import { ScreenStub } from '@/navigation/ScreenStub';

export default function Screen() {
  return <ScreenStub id="settings" extra={<SessionPanel />} />;
}
