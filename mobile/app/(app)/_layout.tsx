// 로그인 + 프로필 있는 화면들 (ROUTING 3장). 가드: session && profile
// 표시 방식(push 가 아닌 것)은 screens.ts 표에서 읽는다 — 값은 표 한 곳에만 (ROUTING 4장)
import { Stack } from 'expo-router';

import { optionsFor } from '@/navigation/presentation';

// 딥링크로 상세 화면에 바로 들어와도 뒤로가기가 홈(탭)이 되게 (ROUTING 5장)
export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      {/* 기록 플로우 전체가 전체 화면 모달 (단계는 record/_layout 안의 Stack) */}
      <Stack.Screen name="record" options={optionsFor('record')} />
      <Stack.Screen name="experience/[id]/publish" options={optionsFor('experiencePublish')} />
      <Stack.Screen name="experience/[id]/log/new" options={optionsFor('experienceLogNew')} />
      <Stack.Screen name="question/[id]/answer" options={optionsFor('questionAnswer')} />
      <Stack.Screen name="card/[id]/ask" options={optionsFor('cardAsk')} />
      <Stack.Screen name="card/[id]/helpful" options={optionsFor('cardHelp')} />
      <Stack.Screen name="card/[id]/qa/[qaId]/answer" options={optionsFor('cardQaAnswer')} />
      <Stack.Screen name="card/[id]/qa/[qaId]/helpful" options={optionsFor('cardAnswerHelpful')} />
      <Stack.Screen name="settings/reminder/[experienceId]" options={optionsFor('settingsReminder')} />
      <Stack.Screen name="profile-edit" options={optionsFor('profileEdit')} />
      <Stack.Screen name="export" options={optionsFor('export')} />
      <Stack.Screen name="report" options={optionsFor('report')} />
      <Stack.Screen name="report/[id]" options={optionsFor('reportDeleted')} />
    </Stack>
  );
}
