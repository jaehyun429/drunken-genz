// ROUTING 4장 — 화면 정의는 src/navigation/screens.ts 의 'login'. 이메일 로그인·가입 (P2-A): 로직 useEmailAuth · view LoginScreen
import { LoginScreen } from '@/features/auth/screens/LoginScreen';

export default function Screen() {
  return <LoginScreen />;
}
