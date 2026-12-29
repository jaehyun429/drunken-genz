// 리마인드 제안 상자 (REC-07a-④ 저장 완료, REC-09-④ 경험 상세). 진행 중일 때만.
// 이미 받으면 "매주 월 21:00 · 바꾸기", 아니면 "매주 기록 알림 받을까요?" + 기본 요일·시각 + 받기·나중에
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Box, Hint, LinkText, WIRE, WireButton } from '@/ui/wire';

import { useReminderEditor } from '../useReminderEditor';

import { PermissionNote } from './PermissionNote';

export function ReminderPrompt({ experienceId, onEdit }: { experienceId: string; onEdit: () => void }) {
  const r = useReminderEditor(experienceId);
  const [later, setLater] = useState(false);
  if (r.loading || r.loadError || !r.inProgress) return null;
  if (r.current)
    return (
      <Box soft>
        <Text style={{ color: WIRE.ink }}>{r.currentLabel}에 기록 알림</Text>
        {r.done === 'saved' ? <Text style={{ fontSize: 13, color: WIRE.sub }}>받기로 했어요</Text> : null}
        <LinkText title="요일·시간 바꾸기 ›" onPress={onEdit} />
        <PermissionNote status={r.permission} onOpenSettings={r.openPhoneSettings} />
      </Box>
    );
  if (later) return null;
  return (
    <Box soft>
      <Text style={{ fontWeight: '600', color: WIRE.ink }}>매주 기록 알림 받을까요?</Text>
      <Text style={{ color: WIRE.sub }}>{r.defaultLabel}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <WireButton title="나중에" kind="secondary" onPress={() => setLater(true)} />
        <WireButton title={r.saving ? '저장하는 중…' : '받기'} onPress={r.acceptDefault} disabled={r.saving} />
      </View>
      <LinkText title="요일·시간 바꾸기 ›" onPress={onEdit} />
      {r.saveError ? <Hint>{r.saveError}</Hint> : null}
    </Box>
  );
}
