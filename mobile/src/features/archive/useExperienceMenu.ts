// 경험 ⋯ 메뉴 로직 (ARC-⑥) — 보관소 카드·경험 상세가 같이 씀
// 수정 · 추가 기록(진행 중만) · 이 경험의 질문 · 공개 설정 · 내보내기 · 고정 · 삭제
import { router, type Href } from 'expo-router';

import { isAppError } from '@/api';
import { ERROR_MESSAGES } from '@/constants/errors';
import type { MyExperience } from '@/models';
import { confirm } from '@/navigation/confirm';

import { useDeleteExperience, useSetPinned } from './hooks';

export type MenuItem = { key: string; label: string; onPress: () => void; danger?: boolean };

export function useExperienceMenu(onDeleted?: () => void) {
  const pin = useSetPinned();
  const del = useDeleteExperience();
  const go = (href: unknown) => router.push(href as Href);

  const itemsFor = (e: MyExperience): MenuItem[] => [
    { key: 'edit', label: '수정', onPress: () => go({ pathname: '/record/activity', params: { editId: e.id } }) },
    ...(e.status === 'in_progress' ? [{ key: 'log', label: '추가 기록', onPress: () => go({ pathname: '/experience/[id]/log/new', params: { id: e.id } }) }] : []),
    { key: 'questions', label: '이 경험의 질문', onPress: () => go({ pathname: '/experience/[id]/questions', params: { id: e.id } }) },
    { key: 'publish', label: '공개 설정', onPress: () => go({ pathname: '/experience/[id]/publish', params: { id: e.id } }) },
    { key: 'export', label: '내보내기', onPress: () => go({ pathname: '/export', params: { ids: e.id } }) },
    { key: 'pin', label: e.pinned ? '고정 해제' : '고정', onPress: () => pin.mutate({ id: e.id, pinned: !e.pinned }) },
    {
      key: 'delete',
      label: '삭제',
      danger: true,
      onPress: () =>
        void confirm({
          title: '이 기록을 지울까요?',
          // TODO(기획): 문구 임시. 공개 중인 카드의 Q&A·커피챗 처리는 E-14 (명세)
          message: `${e.activityName} — 회차 기록과 이 기록에서 나온 질문도 같이 지워지고 되돌릴 수 없어요${e.visibility !== 'private' ? '. 공개된 카드도 사라져요' : ''}`,
          ok: '삭제',
          cancel: '취소',
        }).then((ok) => ok && del.mutate(e.id, { onSuccess: onDeleted })),
    },
  ];

  const error = del.error ?? pin.error;
  return {
    itemsFor,
    busy: del.isPending || pin.isPending,
    errorText: error ? (isAppError(error) ? `${ERROR_MESSAGES[error.code]} (${error.code})` : String(error)) : null,
  };
}
