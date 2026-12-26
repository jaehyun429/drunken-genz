// 기록 플로우의 뼈대 화면들 (ROUTING 4.3). ScreenStub 에 draft 상태와 동작을 붙인 것.
// 디자인이 오면 이 파일의 화면들이 진짜 기록 화면으로 바뀐다 (P4 M4-3)
import { Redirect, router, useFocusEffect, useNavigation, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Button, Text, View } from 'react-native';

import { ScreenStub } from '@/navigation/ScreenStub';
import type { ScreenKey } from '@/navigation/screens';

import { hasContent, isDraftExpired, type Draft, type RecordStep } from '../draft';
import { useDraftHydrated, useDraftStore } from '../draftStore';
import { useRecordFlow } from '../RecordFlow';

function stepHref(step: RecordStep, editId?: string): Href {
  // 단계 이름이 곧 주소 (/record/{step}). 문자열로 만들어서 Href 로 한 번 바꾼다
  return { pathname: `/record/${step}`, params: editId ? { editId } : {} } as unknown as Href;
}

function DraftPanel({ draft, editId }: { draft: Draft | null | undefined; editId?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: 'bold' }}>draft ({editId ? `수정 모드 ${editId} — 폰에 안 남김` : '새 기록 — 폰에 7일'})</Text>
      {draft ? (
        <>
          <Text>마지막 단계: {draft.lastStep}</Text>
          <Text>마지막 수정: {new Date(draft.savedAt).toLocaleString()}</Text>
          <Text>채운 칸: {Object.keys(draft.fields).length ? JSON.stringify(draft.fields) : '없음'}</Text>
        </>
      ) : (
        <Text>없음</Text>
      )}
    </View>
  );
}

// /record — 쓰다 만 새 기록이 있으면 "이어서 쓸까요?", 없으면 활동 찾기로 바로. 수정 모드는 확인 없이
export function RecordEntry() {
  const { editId } = useRecordFlow();
  const hydrated = useDraftHydrated();
  const draft = useDraftStore((s) => s.newDraft);
  const clearNew = useDraftStore((s) => s.clearNew);
  // 7일 계산의 기준 시각은 이 화면을 연 순간 한 번 (렌더마다 시각이 바뀌지 않게)
  const [openedAt] = useState(Date.now);
  const expired = !!draft && isDraftExpired(draft, openedAt);

  // 앱을 켜 둔 채 7일이 지난 경우. 다시 켤 때는 스토어가 버린다 (draftStore merge)
  useEffect(() => {
    if (hydrated && expired) clearNew();
  }, [hydrated, expired, clearNew]);

  if (editId) return <Redirect href={stepHref('activity', editId)} />;
  if (!hydrated) return null;
  if (!hasContent(draft) || expired) return <Redirect href={stepHref('activity')} />;

  return (
    <ScreenStub
      id="record"
      extra={
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: 'bold' }}>이어서 쓸까요?</Text>
          <DraftPanel draft={draft} />
          <Button title={`이어서 쓰기 → ${draft.lastStep}`} onPress={() => router.replace(stepHref(draft.lastStep))} />
          <Button
            title="새로 쓰기 (쓰던 것 지움)"
            onPress={() => {
              clearNew();
              router.replace(stepHref('activity'));
            }}
          />
        </View>
      }
    />
  );
}

// /record/{step} — 단계를 열면 lastStep 을 남기고, draft 상태와 가짜 입력·기록 닫기 버튼을 붙인다
export function RecordStepStub({ id, step }: { id: ScreenKey; step: RecordStep }) {
  const { editId } = useRecordFlow();
  const navigation = useNavigation();
  const touchStep = useDraftStore((s) => s.touchStep);
  const setField = useDraftStore((s) => s.setField);
  const draft = useDraftStore((s) => (editId ? s.editDrafts[editId] : s.newDraft));

  useFocusEffect(
    useCallback(() => {
      touchStep(step, editId);
    }, [touchStep, step, editId]),
  );

  return (
    <ScreenStub
      id={id}
      extra={
        <View style={{ gap: 8 }}>
          <DraftPanel draft={draft} editId={editId} />
          <Button title="가짜 입력 (이 단계 칸 채우기)" onPress={() => setField(step, `입력 ${new Date().toLocaleTimeString()}`, editId)} />
          {/* 기록 모달 전체 닫기 (X). 쓴 내용이 있으면 record/_layout 이 "임시저장하고 나갈까요?" 를 묻는다 */}
          <Button title="기록 닫기 (X)" onPress={() => navigation.getParent()?.goBack()} />
        </View>
      }
    />
  );
}

// /record/saved — 나가는 길은 모두 finish: draft 를 지우고 기록 모달 전체를 닫고 이동
export function RecordSavedStub() {
  const { finish } = useRecordFlow();
  return (
    <ScreenStub
      id="recordSaved"
      onExit={(_exit, href) => {
        finish(href);
        return true;
      }}
    />
  );
}
