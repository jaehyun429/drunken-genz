// 임시 파일 (P1-T2 가드 확인용). P1-T3 에서 (tabs)/index.tsx(홈)로 대체하고 지운다 — 둘 다 "/" 라 같이 있으면 충돌
import { Text, View } from 'react-native';

export default function AppIndexTemp() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>/ — (app) 임시</Text>
    </View>
  );
}
