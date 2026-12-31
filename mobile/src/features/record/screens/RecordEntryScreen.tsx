// /record — 이어서 쓰기 확인 view (ROUTING 4.3). 로직은 useRecordEntry (12/29 로직·모양 분리)
import { Redirect, router } from 'expo-router';

import { BottomCta, Header, LabeledText, Screen, ScreenFooter, ScreenScroll, Section, Surface } from '@/components';

import { STEP_NAME } from '../step';
import { useRecordEntry } from '../useRecordEntry';

import { DraftPanel } from './RecordStepScreen';

export function RecordEntryScreen() {
  const e = useRecordEntry();
  if (e.wait) return null;
  if (e.redirect) return <Redirect href={e.redirect} />;
  if (!e.draft) return null;
  const name = e.draft.fields.activityName;
  return (
    <Screen>
      <Header title="기록하기" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backIcon="close" backLabel="기록 닫기" />
      <ScreenScroll>
        <Section title="이어서 쓸까요?" help="쓰다 만 기록이 폰에 남아 있어요">
          <Surface>
            <LabeledText label="활동명" values={[typeof name === 'string' && name.trim() ? name : '아직 안 적음']} />
            <LabeledText label="멈춘 곳" values={[STEP_NAME[e.draft.lastStep]]} />
            <LabeledText label="마지막으로 쓴 때" values={[new Date(e.draft.savedAt).toLocaleString()]} />
          </Surface>
        </Section>
        {__DEV__ ? <DraftPanel draft={e.draft} /> : null}
      </ScreenScroll>
      <ScreenFooter>
        <BottomCta secondary={{ label: '새로 쓰기 (쓰던 것 지움)', onPress: e.startOver }} primary={{ label: '이어서 쓰기', onPress: e.resume }} />
      </ScreenFooter>
    </Screen>
  );
}
