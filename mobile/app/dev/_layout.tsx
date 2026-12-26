// 개발용 화면 (ROUTING 4.7 /dev/*). 개발 빌드가 아니면 없는 주소처럼 (ROUTING 6장)
import { Stack, Unmatched } from 'expo-router';

export default function DevLayout() {
  if (!__DEV__) return <Unmatched />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
