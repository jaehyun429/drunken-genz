// 내 프로필의 질문·답변 (PRF-01, 확정표 26.1): 프로필 공개 기록에 달린 것만. 펼쳤을 때만 카드 상세를 기록마다 읽음 (Claude 안 부름)
// TODO(소윤): 프로필 응답(/profiles/{id})에 Q&A 가 실리면 그걸로 (팀_질문 S-01)
import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';

import { repos } from '@/api';
import { isAppError } from '@/api/AppError';
import { queryKeys } from '@/api/queryKeys';
import type { MyExperienceBrief } from '@/models';

import { profileQaRows, profileRecords } from './profileRecords';

export function useProfileQa(all: readonly MyExperienceBrief[]) {
  const [open, setOpen] = useState(false);
  const records = profileRecords(all);
  const details = useQueries({
    queries: records.map((e) => ({ queryKey: queryKeys.cards.detail(e.id), queryFn: () => repos.cards.detail(e.id), enabled: open })),
  });
  const qaOf = new Map(records.map((e, i) => [e.id, details[i]?.data?.qa]));
  return {
    open,
    toggle: () => setOpen((v) => !v),
    loading: open && details.some((d) => d.isLoading),
    // 그 사이 공개를 내린 기록(NOT_FOUND)은 에러가 아니라 그냥 안 보임
    failed: details.some((d) => d.isError && !(isAppError(d.error) && d.error.code === 'NOT_FOUND')),
    retry: () => details.forEach((d) => d.isError && void d.refetch()),
    rows: open ? profileQaRows(records, (id) => qaOf.get(id)) : [],
  };
}
