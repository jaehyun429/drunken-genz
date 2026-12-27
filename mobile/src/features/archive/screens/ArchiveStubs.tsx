// 보관소 stub (P2-T4): 내 경험 목록·상세를 훅 응답 그대로 글자로. 디자인 없음
// 가짜 세션에서만 mock 상태 버튼(빈 목록·NETWORK·정상) — 상태 4개(불러오는 중·빈 목록·목록·에러)를 눌러 보며 확인
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Button, Text, View } from 'react-native';

import { setMockArchiveScenario } from '@/api/mock';
import type { ArchiveScenario } from '@/api/mock/config';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import { PageDump, QueryDump } from '@/navigation/QueryDump';
import { ScreenStub } from '@/navigation/ScreenStub';

import { useMyExperience, useMyExperiences } from '../hooks';

function MockScenarioButtons() {
  const { mode } = useSession();
  const qc = useQueryClient();
  if (mode !== 'fake') return null;
  const set = (s: ArchiveScenario) => {
    setMockArchiveScenario(s);
    // 처음 상태로 되돌리고 화면에 붙은 쿼리를 다시 받는다 → "불러오는 중"부터 보임
    void qc.resetQueries({ queryKey: queryKeys.archive.all });
  };
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: 'bold' }}>mock 상태 (가짜 세션에서만)</Text>
      <Button title="mock: 정상 (23개)" onPress={() => set('normal')} />
      <Button title="mock: 빈 목록" onPress={() => set('empty')} />
      <Button title="mock: NETWORK 에러" onPress={() => set('network')} />
      <Button title="mock: 다음 수정 한 번 충돌 (VERSION_CONFLICT)" onPress={() => setMockArchiveScenario('conflictOnce')} />
    </View>
  );
}

export function ArchiveStub() {
  const query = useMyExperiences();
  return (
    <ScreenStub
      id="archive"
      extra={
        <View style={{ gap: 16 }}>
          <MockScenarioButtons />
          <PageDump title="내 경험 (최신순, 20개씩)" query={query} />
        </View>
      }
    />
  );
}

export function ExperienceStub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useMyExperience(id);
  return (
    <ScreenStub
      id="experience"
      extra={
        <View style={{ gap: 16 }}>
          <MockScenarioButtons />
          <QueryDump title="내 경험 하나" query={query} />
        </View>
      }
    />
  );
}
