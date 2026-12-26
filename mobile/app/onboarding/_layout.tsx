// 온보딩 (ROUTING 4.1). 가드: session && !profile
import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
