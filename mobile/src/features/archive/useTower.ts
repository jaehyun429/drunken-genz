// 3D 탑 데이터 (ARC-01) — 보관소 목록(20개씩)이 아니라 가볍게 전부 읽은 것 (12/29, EXPERIENCE_BRIEF_MAX). 못 읽으면 목록 첫 쪽으로
// ⋯ 메뉴는 경험 전체 칸이 필요 → 목록에 없으면(21번째부터) 단건 조회
import { useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { TOWER_MAX_BLOCKS } from '@/constants/limits';
import { useSession } from '@/auth/session';
import type { MyExperience } from '@/models';

import type { BlockItem } from './blocks/BlockView';
import { useMyExperienceBriefs } from './hooks';
import { VISIBILITY_LABEL } from './useArchive';

export const DRAFT_BLOCK_ID = 'draft';

export function useTower(params: { experiences: MyExperience[]; draftName: string | null }) {
  const { experiences, draftName } = params;
  const briefs = useMyExperienceBriefs();
  const qc = useQueryClient();
  const { userId } = useSession();
  const all = briefs.data ?? experiences;

  // TODO(디자인): D-10 나무 블록 = 폰 임시저장 + 진행 중 (임시)
  const everything = useMemo<BlockItem[]>(
    () => [
      ...(draftName ? [{ id: DRAFT_BLOCK_ID, title: draftName, genre: '작성 중', done: false, tags: { status: '작성 중', visibility: '나만 보기' } }] : []),
      ...all.map((e) => ({
        id: e.id,
        title: e.activityName,
        genre: e.genre,
        done: e.status !== 'in_progress',
        tags: { status: e.status === 'in_progress' ? '진행 중' : '끝', visibility: VISIBILITY_LABEL[e.visibility] ?? '나만 보기' },
      })),
    ],
    [all, draftName],
  );

  // 최신 20개까지만 쌓음 (결정표 11-2). 쌓는 모양·접는 규칙은 src/three (3D 세션)
  const items = useMemo(() => everything.slice(0, TOWER_MAX_BLOCKS), [everything]);

  async function experienceFor(id: string): Promise<MyExperience | null> {
    const loaded = experiences.find((e) => e.id === id);
    if (loaded || !userId) return loaded ?? null;
    return qc.fetchQuery({ queryKey: queryKeys.archive.detail(userId, id), queryFn: () => repos.archive.getMine({ userId, id }) }).catch(() => null);
  }

  return { items, hasMore: everything.length > items.length, experienceFor };
}
