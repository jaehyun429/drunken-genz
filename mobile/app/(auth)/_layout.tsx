// 로그인 전 화면들 (ROUTING 4.1). 가드: !session
import { Stack } from 'expo-router';

// 로그아웃 상태로 막힌 주소에 오면 시작 화면부터 (없으면 알파벳 순 첫 파일 login 이 뜬다)
export const unstable_settings = {
  initialRouteName: 'welcome',
};

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
