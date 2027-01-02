// /report 신고·차단 로직 (QA-05, 시트, ROUTING v0.3.24 ?targetType=&targetId=) — 모양과 분리
// 사유 4개 중 하나(기타만 80자 필수) + 차단(선택). 신고한 글은 내 화면에서 바로 숨김 (서버 + 카드 캐시 다시 받기)
// ⚠ real 신고는 운영 검토 대상 → 확인은 mock 으로만 (하영 12/29)
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText, repos } from '@/api';
import { REPORT_OTHER, REPORT_REASONS } from '@/constants/choices';
import { REPORT_NOTE_MAX } from '@/constants/limits';
import { REPORT_TARGET_TYPES, type ReportTarget } from '@/models';

import { REPORT_TEXT, reportProblem } from './format';
import { useReport } from './hooks';

export function useReportForm() {
  const { targetType, targetId = '' } = useLocalSearchParams<{ targetType?: string; targetId?: string }>();
  const target = (REPORT_TARGET_TYPES as readonly string[]).includes(targetType ?? '') ? (targetType as ReportTarget) : null;
  // 서버가 아직 안 받는 대상(카드·사용자·AI 질문)은 진짜 계정에서 '준비 중'
  const ready = !!target && repos.reports.targets.includes(target);
  const text = REPORT_TEXT[target ?? 'qa_question'];
  const report = useReport();
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [block, setBlock] = useState(false);
  const problem = reportProblem(reason, note);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/explore' as Href));

  return {
    // 모르는 대상·준비 중인 대상 → 안내만
    notice: !target || !targetId ? '신고할 글을 찾지 못했어요' : ready ? null : text.notReady,
    ask: text.ask,
    after: text.after,
    canBlock: text.canBlock,
    reasons: REPORT_REASONS.map((r) => ({ label: r, selected: reason === r })),
    pick: setReason,
    otherOpen: reason === REPORT_OTHER,
    note,
    setNote,
    max: REPORT_NOTE_MAX,
    block,
    toggleBlock: () => setBlock((b) => !b),
    canSubmit: ready && !!targetId && !problem && !report.isPending,
    busy: report.isPending,
    error: report.error ? errorText(report.error) : null,
    submit: () =>
      ready &&
      reason &&
      report.mutate(
        { targetType: target, targetId, reason, note: reason === REPORT_OTHER ? note.trim() : null, block: block && text.canBlock },
        // 카드가 통째로 안 보이게 되면 그 카드 화면으로 돌아가지 않고 탐색으로
        { onSuccess: (r) => (r.targetType === 'card' || (r.targetType === 'user' && r.blocked) ? router.dismissTo('/explore' as Href) : close()) },
      ),
    close,
  };
}
