// /record — 이어서 쓰기 확인 view (ROUTING 4.3). 로직은 useRecordEntry (12/29 로직·모양 분리)
import { Redirect } from 'expo-router';
import { Button, Text, View } from 'react-native';

import { ScreenStub } from '@/navigation/ScreenStub';

import { useRecordEntry } from '../useRecordEntry';

import { DraftPanel } from './RecordStepScreen';

export function RecordEntryScreen() {
  const e = useRecordEntry();
  if (e.wait) return null;
  if (e.redirect) return <Redirect href={e.redirect} />;
  if (!e.draft) return null;
  return (
    <ScreenStub
      id="record"
      extra={
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: 'bold' }}>이어서 쓸까요?</Text>
          <DraftPanel draft={e.draft} />
          <Button title={`이어서 쓰기 → ${e.draft.lastStep}`} onPress={e.resume} />
          <Button title="새로 쓰기 (쓰던 것 지움)" onPress={e.startOver} />
        </View>
      }
    />
  );
}
