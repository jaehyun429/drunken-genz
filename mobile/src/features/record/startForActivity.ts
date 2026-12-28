// 활동 페이지 '해봤어요 · 기록하기' / '먼저 남기기' (ACT-01-③ · 01a-④): 공식 활동을 미리 고른 빈 기록 1단계로
// 공식 활동은 draft 칸으로 넘김 — 주소 param 은 그대로 (ROUTING 4.3 · v0.3.16 ACT-01)
import { router, type Href } from 'expo-router';

import type { GenreActivity } from '@/models';
import { confirm } from '@/navigation/confirm';

import { hasContent } from './draft';
import { OFFICIAL_PICK_KEY, type OfficialPick } from './screens/StepFields';
import { useDraftStore } from './draftStore';

export async function startRecordForActivity(activity: Pick<GenreActivity, 'id' | 'name' | 'genre' | 'type'>): Promise<void> {
  const store = useDraftStore.getState();
  if (hasContent(store.newDraft)) {
    const ok = await confirm({ title: '쓰다 만 기록이 있어요', message: '지우고 이 활동으로 새로 쓸까요?', ok: '새로 쓰기', cancel: '취소' });
    if (!ok) return;
  }
  store.clearNew();
  store.setField('officialActivityId', activity.id);
  // 활동명은 공식 이름으로 채워 두고 고칠 수 있게. 분야는 추천만 (ROUTING v0.3.11: 자동 선택 안 함)
  store.setField('activityName', activity.name);
  // 1단계 '공식 활동: 이름'·분야 추천에 쓰는 칸 (주소엔 안 실음)
  store.setField(OFFICIAL_PICK_KEY, { name: activity.name, genre: activity.genre, type: activity.type } satisfies OfficialPick);
  router.push('/record/activity' as Href);
}
