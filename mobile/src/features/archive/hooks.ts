// 보관소 훅 (P2-T4). 내 경험을 Supabase 에서 읽기만. 화면은 이 훅만 부른다
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import type { ExperienceLogInput } from '@/models';

// 최신순 20개씩. 로그인 안 됐으면 부르지 않음
export function useMyExperiences() {
  const { userId } = useSession();
  return useInfiniteQuery({
    queryKey: queryKeys.archive.list(userId ?? ''),
    queryFn: ({ pageParam }) => repos.archive.listMine({ userId: userId!, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!userId,
  });
}

// 내 경험 가볍게 전부 (3D 탑·알림 설정의 진행 중 목록, 12/29). 보관소 목록(20개씩)과 따로 — Claude 안 부름
export function useMyExperienceBriefs() {
  const { userId } = useSession();
  return useQuery({ queryKey: queryKeys.archive.brief(userId ?? ''), queryFn: () => repos.archive.listBrief({ userId: userId! }), enabled: !!userId });
}

// 없거나 남의 것 → AppError NOT_FOUND (화면은 이동하지 않고 안에서 표시, ROUTING 6장)
export function useMyExperience(experienceId: string | undefined) {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.archive.detail(userId ?? '', experienceId ?? ''),
    queryFn: () => repos.archive.getMine({ userId: userId!, id: experienceId! }),
    enabled: !!userId && !!experienceId,
  });
}

// 상단 고정 (ARC-④) — 보관소 다시 받음
export function useSetPinned() {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; pinned: boolean }) => repos.archive.setPinned({ userId: userId!, ...input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.archive.all }),
  });
}

// 삭제 (ARC-⑥, T5b). 회차 기록·질문은 DB 가 같이 지움 → 보관소·질문·카드·공개 상태 다시 받음
export function useDeleteExperience() {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repos.archive.deleteMine({ userId: userId!, id }),
    retry: 0,
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.archive.all }),
        qc.invalidateQueries({ queryKey: queryKeys.myQuestions.all }),
        qc.invalidateQueries({ queryKey: queryKeys.cards.all }),
        qc.invalidateQueries({ queryKey: queryKeys.publish.all }),
      ]),
  });
}

// 내 질문 전부 (경험마다 질문 수, 담은 질문 ARC-02). Supabase 읽기, Claude 안 부름
export function useAllMyQuestions() {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.myQuestions.listAll(userId ?? ''),
    queryFn: () => repos.myQuestions.listAll({ userId: userId! }),
    enabled: !!userId,
  });
}

// 회차 기록 목록 (REC-09-②). 최신순
export function useExperienceLogs(experienceId: string | undefined) {
  const { userId } = useSession();
  return useQuery({
    queryKey: queryKeys.logs.forExperience(userId ?? '', experienceId ?? ''),
    queryFn: () => repos.logs.listMine({ userId: userId!, experienceId: experienceId! }),
    enabled: !!userId && !!experienceId,
  });
}

// 회차 기록 저장 (REC-09a-⑥). id 는 화면이 열릴 때 만든 것 — 다시 눌러도 같은 id 라 중복 없음. 다시 시도 0번
export function useCreateLog(experienceId: string) {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; input: ExperienceLogInput }) => repos.logs.createMine({ userId: userId!, experienceId, ...input }),
    retry: 0,
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: queryKeys.logs.all }), qc.invalidateQueries({ queryKey: [...queryKeys.archive.all, 'homeWeek'] })]),
  });
}
