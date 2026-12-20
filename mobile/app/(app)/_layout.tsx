// 로그인 + 프로필 있는 화면들 (ROUTING 3장). 가드: session && profile
import { Stack } from 'expo-router';

// 딥링크로 상세 화면에 바로 들어와도 뒤로가기가 홈(탭)이 되게 (ROUTING 5장)
export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function AppLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
