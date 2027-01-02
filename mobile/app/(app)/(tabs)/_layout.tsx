// 하단 탭 4개 (ROUTING 3장, PRD 11/03 순서: 홈 / 내 경험 / 탐색 / 프로필).
// 기본 탭바 + 글자 라벨만. 아이콘·커스텀 TabBar 는 디자인 단계(P3)에서
import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarIcon: () => null }}>
      <Tabs.Screen name="index" options={{ title: '홈' }} />
      <Tabs.Screen name="archive" options={{ title: '내 경험' }} />
      <Tabs.Screen name="explore" options={{ title: '탐색' }} />
      <Tabs.Screen name="profile" options={{ title: '프로필' }} />
    </Tabs>
  );
}
