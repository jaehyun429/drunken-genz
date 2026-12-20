// 루트 레이아웃 (P1-T1: 빈 Stack 하나). 가드·Provider 는 P1-T2 에서 (ROUTING 3장)
import { Stack } from 'expo-router';

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
