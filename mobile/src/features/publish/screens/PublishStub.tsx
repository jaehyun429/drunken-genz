// 공개 설정 stub + 미리보기·공개 상태 응답 (ROADMAP P2). 지금은 mock 저장소
// 확정·내리기 버튼은 P4 (로직 없음). exp-stale·?visibility=profile 로 에러 모양 확인
import { useLocalSearchParams } from 'expo-router';

import { QueryDump } from '@/navigation/QueryDump';
import { ScreenStub } from '@/navigation/ScreenStub';

import { usePublishPreview, usePublishStatus } from '../hooks';

export function PublishStub() {
  const { id, visibility } = useLocalSearchParams<{ id: string; visibility?: string }>();
  const preview = usePublishPreview(id, visibility === 'profile' ? 'profile' : 'anonymous');
  const status = usePublishStatus(id);
  return (
    <ScreenStub
      id="experiencePublish"
      extra={
        <>
          <QueryDump title="GET /publish/status/{id} (mock)" query={status} />
          <QueryDump title="POST /publish/preview (mock)" query={preview} />
        </>
      }
    />
  );
}
