// 리마인드 제안 상자 (REC-07a-④ 저장 완료, REC-09-④ 경험 상세). 진행 중일 때만.
// 이미 받으면 "매주 월 21:00 · 바꾸기", 아니면 "매주 기록 알림 받을까요?" + 기본 요일·시각 + 받기·나중에
import { ButtonRow, Surface, TextButton, Txt } from '@/components';

import { useState } from 'react';


import { useReminderEditor } from '../useReminderEditor';

import { PermissionNote } from './PermissionNote';

export function ReminderPrompt({ experienceId, onEdit }: { experienceId: string; onEdit: () => void }) {
  const r = useReminderEditor(experienceId);
  const [later, setLater] = useState(false);
  if (r.loading || r.loadError || !r.inProgress) return null;
  if (r.current)
    return (
      <Surface tone="blue">
        <Txt>{r.currentLabel}에 기록 알림</Txt>
        {r.done === 'saved' ? <Txt variant="detailM" color="secondary">받기로 했어요</Txt> : null}
        <TextButton label="요일·시간 바꾸기" showChevron onPress={onEdit} />
        <PermissionNote status={r.permission} onOpenSettings={r.openPhoneSettings} />
      </Surface>
    );
  if (later) return null;
  return (
    <Surface tone="blue">
      <Txt variant="bodyB">매주 기록 알림 받을까요?</Txt>
      <Txt color="secondary">{r.defaultLabel}</Txt>
      <ButtonRow secondary={{ label: '나중에', onPress: () => setLater(true) }} primary={{ label: r.saving ? '저장하는 중…' : '받기', disabled: r.saving, onPress: r.acceptDefault }} />
      <TextButton label="요일·시간 바꾸기" showChevron onPress={onEdit} />
      {r.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{r.saveError}</Txt> : null}
    </Surface>
  );
}
