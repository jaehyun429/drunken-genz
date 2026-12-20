// 없는 주소 (ROUTING 3장). <Unavailable /> 부품은 P3 — 지금은 글자만
import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function NotFound() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 }}>
      <Text>없는 화면이에요</Text>
      <Link href="/">홈으로</Link>
    </View>
  );
}
