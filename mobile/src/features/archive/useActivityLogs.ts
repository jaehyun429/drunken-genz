// 진행 중 활동 상세 로직 (REC-09, 12/28) — 회차 목록·흐름 요약 자리·끝으로 바꾸기. view 는 ExperienceDetailScreen 의 ActivityPart
// 흐름 요약(/flow-summary, 소윤)은 서버 없음 → 안내만. 리마인드(REC-09-④)는 알림 권한 작업 뒤 (ROADMAP 회의 뒤 1순위)
import { useState } from 'react';

import { isAppError } from '@/api';
import { ERROR_MESSAGES } from '@/constants/errors';
import { PERIOD_PATTERN } from '@/constants/limits';
import { fieldsFromExperience, normalizeMonth, validateForSave } from '@/features/record/fields';
import { useUpdateExperience } from '@/features/record/hooks';
import { logTitle, todayString } from '@/features/record/review';
import type { MyExperience } from '@/models';

import { useExperienceLogs } from './hooks';

export function useActivityLogs(e: MyExperience) {
  const logs = useExperienceLogs(e.id);
  const update = useUpdateExperience();
  const [endOpen, setEndOpen] = useState(false);
  const [endMonth, setEndMonth] = useState(todayString().slice(0, 7));
  const [endError, setEndError] = useState<string | null>(null);
  const list = logs.data ?? [];

  // 끝으로 바꾸기 (REC-09-⑤): 상태 끝 + 끝 달. 흐름 요약 확정은 서버 생기면
  const end = () => {
    const month = normalizeMonth(endMonth);
    if (!PERIOD_PATTERN.test(month)) return setEndError('끝 달은 2026.12 처럼 적어 주세요');
    const fields = { ...fieldsFromExperience(e), status: 'done' as const, periodEnd: month };
    // 상황이 빈 예전 기록도 끝으로 바꿀 수 있게 — 상황 채우기는 '수정하기'에서 안내 (01/02)
    const problems = validateForSave(fields).filter((p) => p.field !== 'situationChips');
    if (problems.length) return setEndError(`${problems[0].reason} — 먼저 수정에서 고쳐 주세요`);
    setEndError(null);
    update.mutate({ id: e.id, input: fields, lastUpdatedAt: e.updatedAt }, { onSuccess: () => setEndOpen(false) });
  };

  return {
    logs,
    items: list.map((l) => ({ log: l, title: logTitle(l, list) })),
    flowText: list.length >= 2 ? `흐름 요약은 준비 중이에요 · 회차 기록 ${list.length}개` : '기록이 쌓이면 흐름을 보여드려요',
    endOpen,
    setEndOpen,
    endMonth,
    setEndMonth: (t: string) => (setEndMonth(t), setEndError(null)),
    end,
    ending: update.isPending,
    endError: endError ?? (update.error ? (isAppError(update.error) ? `${ERROR_MESSAGES[update.error.code]} (${update.error.code})` : String(update.error)) : null),
  };
}
