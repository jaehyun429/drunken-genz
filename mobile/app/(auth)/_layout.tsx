// 로그인 전 화면들 (ROUTING 4.1). 가드: !session
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
