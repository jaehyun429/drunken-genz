// 기록 플로우 (ROUTING 4.3). (app) 에서 전체 화면 모달로 뜨고, 단계끼리는 이 Stack 안에서 push
// draft·닫기 확인·저장 후 닫기는 RecordFlowProvider (src/features/record)
import { Stack } from 'expo-router';

import { RecordFlowProvider } from '@/features/record/RecordFlow';
import { optionsFor } from '@/navigation/presentation';

export default function RecordLayout() {
  return (
    <RecordFlowProvider>
      <Stack screenOptions={{ headerShown: false }}>
        {/* 저장 완료에선 제스처로 기록 단계로 돌아가지 않게 (뒤로가기 = 홈으로, RecordSavedScreen) */}
        <Stack.Screen name="saved" options={{ ...optionsFor('recordSaved'), gestureEnabled: false }} />
      </Stack>
    </RecordFlowProvider>
  );
}
