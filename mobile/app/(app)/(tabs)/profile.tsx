// 내 프로필 탭 자리 (ROUTING 4.2 /profile). P1-T4 에서 ScreenStub 으로 바뀐다
import { Text, View } from 'react-native';

export default function Tab() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>/profile — 내 프로필</Text>
    </View>
  );
}
