// 저장 완료 로직 (ROUTING 4.3, 12/27 하영) — 모양과 분리 (ROADMAP 2.9). view 는 screens/RecordSavedScreen
// 저장한 기록 요약 + 나가는 길 4개. 모두 기록 모달 전체를 닫고 이동 (RecordFlow finish). 뒤로가기 = 홈으로
import { useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler } from 'react-native';

import { useMyExperience } from '@/features/archive/hooks';
import { usePublishDefault, useSetPublishDefault } from '@/features/publish/hooks';

import { useRecordFlow } from './RecordFlow';
import { defaultToSave, savedVisibility, type SavedVisibilityState } from './savedVisibility';

export function useRecordSaved() {
  const { finish } = useRecordFlow();
  const { id, summarize } = useLocalSearchParams<{ id?: string; summarize?: string }>();
  const experience = useMyExperience(id);

  // 공개 범위 (결정표 8-2, B-13). 고르기만 하고 실제 공개는 미리보기에서 확정
  const saved = usePublishDefault();
  const saveDefault = useSetPublishDefault();
  const [touched, setTouched] = useState<Partial<SavedVisibilityState>>({});
  const choice = savedVisibility(touched, saved.data);
  const change = (patch: Partial<SavedVisibilityState>) => {
    const next = { ...choice, ...patch };
    setTouched(next);
    // 체크가 켜져 있거나 방금 끈 경우만 저장 (저장 중에 또 눌러도 마지막 값이 남게 저장된 값과 비교하지 않음)
    if (next.sameForAll || choice.sameForAll) saveDefault.mutate(defaultToSave(next));
  };
  const visibilityNow = experience.data?.visibility;

  const goHome = useCallback(() => finish('/' as Href), [finish]);

  // 안드로이드 뒤로 = 홈으로 (기록 단계로 돌아가면 이미 비워진 draft 라 저장이 막힘)
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goHome();
        return true;
      });
      return () => sub.remove();
    }, [goHome]),
  );

  return {
    id: id ?? null,
    experience,
    // 한 줄·보강을 썼으면 정리 확인 (CLAUDE.md 6장)
    canSummarize: !!summarize,
    // 이미 공개 중인 기록을 고친 거면 범위를 다시 묻지 않고 공개 설정으로 ("다시 공개할까요?")
    alreadyPublic: !!visibilityNow && visibilityNow !== 'private',
    choice,
    pickVisibility: (visibility: SavedVisibilityState['visibility']) => change({ visibility }),
    toggleSameForAll: () => change({ sameForAll: !choice.sameForAll }),
    defaultError: saveDefault.isError,
    goPreview: () => id && finish({ pathname: '/experience/[id]/publish', params: { id, start: 'preview' } } as unknown as Href),
    goPublish: () => id && finish({ pathname: '/experience/[id]/publish', params: { id } } as unknown as Href),
    goHome,
    goExperience: () => id && finish({ pathname: '/experience/[id]', params: { id } } as unknown as Href),
    goEdit: () => id && finish({ pathname: '/record/activity', params: { editId: id } } as unknown as Href),
    // 리마인드 요일·시간 바꾸기 (REC-07a-④) — 기록 모달을 닫고 설정 화면으로
    goReminder: () => id && finish({ pathname: '/settings/reminder/[experienceId]', params: { experienceId: id } } as unknown as Href),
    goSummarize: () => id && finish({ pathname: '/experience/[id]/summarize', params: { id } } as unknown as Href),
  };
}
