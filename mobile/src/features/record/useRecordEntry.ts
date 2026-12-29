// /record 로직 (ROUTING 4.3) — 쓰다 만 새 기록이 있으면 "이어서 쓸까요?", 없으면 활동 찾기로. 수정 모드는 확인 없이. view 는 screens/RecordEntryScreen
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';

import { hasContent, isDraftExpired } from './draft';
import { useDraftHydrated, useDraftStore } from './draftStore';
import { useRecordFlow } from './RecordFlow';
import { stepHref } from './step';

export function useRecordEntry() {
  const { editId } = useRecordFlow();
  const hydrated = useDraftHydrated();
  const draft = useDraftStore((s) => s.newDraft);
  const clearNew = useDraftStore((s) => s.clearNew);
  // 7일 계산의 기준 시각은 이 화면을 연 순간 한 번 (렌더마다 시각이 바뀌지 않게)
  const [openedAt] = useState(Date.now);
  const expired = !!draft && isDraftExpired(draft, openedAt);

  // 앱을 켜 둔 채 7일이 지난 경우. 다시 켤 때는 스토어가 버린다 (draftStore merge)
  useEffect(() => {
    if (hydrated && expired) clearNew();
  }, [hydrated, expired, clearNew]);

  // 어디로 바로 보낼지 (null = 이어서 쓸까요 화면)
  // 'wait' = 폰 저장소를 아직 못 읽음 (아무것도 안 그림)
  const wait = !editId && !hydrated;
  const redirect: Href | null = editId ? stepHref('activity', editId) : wait ? null : !hasContent(draft) || expired ? stepHref('activity') : null;
  return {
    wait,
    redirect,
    draft: hasContent(draft) ? draft : null,
    resume: () => draft && router.replace(stepHref(draft.lastStep)),
    startOver: () => {
      clearNew();
      router.replace(stepHref('activity'));
    },
  };
}
