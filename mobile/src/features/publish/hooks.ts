// 공개 훅 (PUB-01). 미리보기는 DB 를 안 바꾸므로 조회(query)로 다룬다
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { invalidate, queryKeys } from '@/api/queryKeys';
import type { ConfirmInput } from '@/api/repositories';
import { useSession } from '@/auth/session';
import type { Visibility } from '@/models';

export function usePublishPreview(experienceId: string | undefined, visibility: 'anonymous' | 'profile', enabled = true) {
  return useQuery({
    queryKey: queryKeys.publish.preview(experienceId ?? '', visibility),
    queryFn: () => repos.publish.preview(experienceId!, visibility),
    enabled: enabled && !!experienceId,
    retry: false,
    // 확정 직전에 늘 새 hash 로 (캐시된 미리보기로 확정하면 STALE)
    staleTime: 0,
  });
}

export function usePublishStatus(experienceId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.publish.status(experienceId ?? ''),
    queryFn: () => repos.publish.status(experienceId!),
    enabled: !!experienceId,
  });
}

// 409 PUBLISH_PREVIEW_STALE 이면 화면이 미리보기를 다시 보여줌 (error.details = 새 미리보기 응답 통째, usePublishFlow)
export function useConfirmPublish() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ConfirmInput) => repos.publish.confirm(input),
    onSuccess: (_, input) => invalidate.afterPublish(qc, input.experienceId),
  });
}

export function useUnpublish() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (experienceId: string) => repos.publish.unpublish(experienceId),
    onSuccess: (_, experienceId) => invalidate.afterPublish(qc, experienceId),
  });
}

export function usePublishSettings(experienceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (acceptQuestions: boolean) => repos.publish.settings(experienceId, acceptQuestions),
    onSuccess: () => invalidate.afterPublish(qc, experienceId),
  });
}

// 앞으로 쓰는 기록의 기본 공개 범위 (결정표 8-2, 저장 완료 화면의 체크)
export function usePublishDefault() {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.publish.default(userId ?? ''),
    queryFn: () => repos.publishDefault.get(userId!),
    enabled: !!userId,
  });
}

export function useSetPublishDefault() {
  const qc = useQueryClient();
  const { userId } = useSession();
  return useMutation({
    mutationFn: (visibility: Visibility | null) => repos.publishDefault.set({ userId: userId!, visibility }),
    onSuccess: (_, visibility) => qc.setQueryData(queryKeys.publish.default(userId ?? ''), visibility),
  });
}
