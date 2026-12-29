// /report 신고·차단 로직 (QA-05, 시트, ROUTING v0.3.20 ?targetType=qa_question|qa_answer&targetId=<qaId>) — 모양과 분리
// 사유 4개 중 하나(기타만 80자 필수) + 차단(선택). 신고한 글은 내 화면에서 바로 숨김 (서버 + 카드 캐시 다시 받기)
// ⚠ real 신고는 운영 검토 대상 → 확인은 mock 으로만 (하영 12/29)
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText } from '@/api';
import { REPORT_OTHER, REPORT_REASONS } from '@/constants/choices';
import { REPORT_NOTE_MAX } from '@/constants/limits';
import { REPORT_TARGET_TYPES, type ReportTarget } from '@/models';

import { reportProblem } from './format';
import { useReport } from './hooks';

export function useReportForm() {
  const { targetType, targetId = '' } = useLocalSearchParams<{ targetType?: string; targetId?: string }>();
  const target = (REPORT_TARGET_TYPES as readonly string[]).includes(targetType ?? '') ? (targetType as ReportTarget) : null;
  const report = useReport();
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [block, setBlock] = useState(false);
  const problem = reportProblem(reason, note);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/explore' as Href));

  return {
    // 모르는 대상(카드·사용자 신고는 아직 없음) → 안내만
    unsupported: !target || !targetId,
    what: target === 'qa_answer' ? '작성자 답변' : '질문',
    reasons: REPORT_REASONS.map((r) => ({ label: r, selected: reason === r })),
    pick: setReason,
    otherOpen: reason === REPORT_OTHER,
    note,
    setNote,
    max: REPORT_NOTE_MAX,
    block,
    toggleBlock: () => setBlock((b) => !b),
    canSubmit: !!target && !problem && !report.isPending,
    busy: report.isPending,
    error: report.error ? errorText(report.error) : null,
    submit: () =>
      target && reason && report.mutate({ targetType: target, targetId, reason, note: reason === REPORT_OTHER ? note.trim() : null, block }, { onSuccess: close }),
    close,
  };
}
