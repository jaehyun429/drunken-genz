// 기록 플로우 (ROUTING 4.3). (app) 에서 전체 화면 모달로 뜨고, 단계끼리는 이 Stack 안에서 push
// draft 스토어 연결·닫기 확인·저장 후 모달 전체 닫기는 P1-T6
import { Stack } from 'expo-router';

import { optionsFor } from '@/navigation/presentation';

export default function RecordLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="saved" options={optionsFor('recordSaved')} />
    </Stack>
  );
}
