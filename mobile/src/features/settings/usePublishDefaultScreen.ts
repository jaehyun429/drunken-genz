// /settings/publish-default 로직 (SET-02) — 모양과 분리. 고르면 바로 저장
// 앞으로 쓰는 기록의 저장 완료 화면에서 미리 골라져 있을 값일 뿐, 공개는 늘 미리보기 → 확정을 거친다. 이미 쓴 기록은 안 바뀜
// TODO(기획): 기본값을 정해 두면 저장 때 아예 안 묻는지 (팀_질문 J-20) — 지금은 그 값이 골라진 채로 물음
import { router, type Href } from 'expo-router';

import { errorText } from '@/api';
import { usePublishDefault, useSetPublishDefault } from '@/features/publish/hooks';

import { PUBLISH_DEFAULT_OPTIONS } from './publishDefaultOptions';

export function usePublishDefaultScreen() {
  const saved = usePublishDefault();
  const save = useSetPublishDefault();
  return {
    back: () => (router.canGoBack() ? router.back() : router.replace('/settings' as Href)),
    loading: saved.isPending,
    loadError: saved.error ? errorText(saved.error) : null,
    retry: () => void saved.refetch(),
    options: PUBLISH_DEFAULT_OPTIONS.map((o) => ({ ...o, selected: (saved.data ?? null) === o.value })),
    pick: (value: (typeof PUBLISH_DEFAULT_OPTIONS)[number]['value']) => save.mutate(value),
    saveError: save.error ? errorText(save.error) : null,
  };
}
