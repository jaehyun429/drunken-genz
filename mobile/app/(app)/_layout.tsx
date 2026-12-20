// 로그인 + 프로필 있는 화면들 (ROUTING 3장). 가드: session && profile
// initialRouteName='(tabs)' 는 탭이 생기는 P1-T3 에서 넣는다
import { Stack } from 'expo-router';

export default function AppLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
