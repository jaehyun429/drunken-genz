// 시작 화면 자리 (ROUTING 4.1 /welcome). P1-T4 에서 ScreenStub 으로 바뀐다
import { Text, View } from 'react-native';

export default function Welcome() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>/welcome — (auth)</Text>
    </View>
  );
}
