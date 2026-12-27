// 기록 플로우의 뼈대 화면들 (ROUTING 4.3). ScreenStub 에 draft 상태와 동작을 붙인 것.
// 디자인이 오면 이 파일의 화면들이 진짜 기록 화면으로 바뀐다 (P4 M4-3)
import { Redirect, router, useFocusEffect, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Button, Text, View } from 'react-native';

import { isAppError } from '@/api/AppError';
import { ERROR_MESSAGES } from '@/constants/errors';
import { useMyExperience } from '@/features/archive/hooks';
import { ScreenStub } from '@/navigation/ScreenStub';
import type { ScreenKey } from '@/navigation/screens';

import { hasContent, isDraftExpired, type Draft, type RecordStep } from '../draft';
import { useDraftHydrated, useDraftStore } from '../draftStore';
import { fieldsFromExperience, readFields, validateForSave, type RecordFields } from '../fields';
import { useCreateExperience, useUpdateExperience } from '../hooks';
import { useRecordFlow } from '../RecordFlow';

import { StepFields } from './StepFields';

// 수정 모드에서 버전 확인용으로 draft 에 같이 두는 값 (저장된 경험의 updated_at 글자 그대로)
const BASE_UPDATED_AT = '__baseUpdatedAt';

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

// /record/{step} — 단계를 열면 lastStep 을 남기고, 칸 입력·저장(P2-T5a)·기록 닫기를 붙인다
export function RecordStepStub({ id, step }: { id: ScreenKey; step: RecordStep }) {
  const { editId } = useRecordFlow();
  const navigation = useNavigation();
  const touchStep = useDraftStore((s) => s.touchStep);
  const setField = useDraftStore((s) => s.setField);
  const setFields = useDraftStore((s) => s.setFields);
  const clearNew = useDraftStore((s) => s.clearNew);
  const clearEdit = useDraftStore((s) => s.clearEdit);
  const draft = useDraftStore((s) => (editId ? s.editDrafts[editId] : s.newDraft));
  const create = useCreateExperience();
  const update = useUpdateExperience();
  const saving = create.isPending || update.isPending;
  const [showProblems, setShowProblems] = useState(false);

  useFocusEffect(
    useCallback(() => {
      touchStep(step, editId);
    }, [touchStep, step, editId]),
  );

  // 수정 모드: 저장된 경험으로 칸을 한 번 채운다 (버전 확인용 updated_at 도 같이)
  const existing = useMyExperience(editId);
  const loaded = !editId || (draft?.fields[BASE_UPDATED_AT] !== undefined);
  useEffect(() => {
    if (editId && !loaded && existing.data) {
      setFields({ ...fieldsFromExperience(existing.data), [BASE_UPDATED_AT]: existing.data.updatedAt }, editId);
    }
  }, [editId, loaded, existing.data, setFields]);

  const fields = readFields(draft?.fields ?? {});
  const problems = validateForSave(fields);
  const set = <K extends keyof RecordFields>(key: K, value: RecordFields[K]) => setField(key, value, editId);
  const error = create.error ?? update.error;

  // 저장 버튼 (screens.ts exits 의 recordSaved). 검사 → insert/update → draft 지우고 저장 완료로
  const save = () => {
    if (saving) return; // 저장 중에 또 눌러도 무시 (두 번 저장 방지)
    if (problems.length) {
      setShowProblems(true);
      return;
    }
    const summarize = !!fields.oneLiner.trim() || Object.values(fields.didNotes).some((n) => n.trim());
    const done = (experienceId: string) => {
      if (editId) clearEdit(editId);
      else clearNew();
      router.replace({ pathname: '/record/saved', params: { id: experienceId, ...(summarize ? { summarize: '1' } : {}) } } as unknown as Href);
    };
    if (editId) {
      const lastUpdatedAt = draft?.fields[BASE_UPDATED_AT];
      if (typeof lastUpdatedAt !== 'string') return;
      update.mutate({ id: editId, input: fields, lastUpdatedAt }, { onSuccess: (e) => done(e.id) });
    } else {
      create.mutate(fields, { onSuccess: (e) => done(e.id) });
    }
  };

  // 충돌 뒤: 최신 내용을 다시 받아 칸을 덮어쓴다 (ROUTING 6장 "다시 불러오기")
  const reload = async () => {
    const fresh = await existing.refetch();
    if (editId && fresh.data) setFields({ ...fieldsFromExperience(fresh.data), [BASE_UPDATED_AT]: fresh.data.updatedAt }, editId);
    update.reset();
  };

  return (
    <ScreenStub
      id={id}
      onExit={(exit) => {
        if ('to' in exit && exit.to === 'recordSaved') {
          save();
          return true;
        }
        return false;
      }}
      extra={
        <View style={{ gap: 8 }}>
          {editId && !loaded ? (
            <Text>
              {existing.isError ? `수정할 경험을 못 불러옴: ${isAppError(existing.error) ? existing.error.code : String(existing.error)}` : '수정할 경험 불러오는 중…'}
            </Text>
          ) : (
            <StepFields step={step} f={fields} set={set} setAll={(all) => setFields(all, editId)} />
          )}
          <Text style={{ fontWeight: 'bold' }}>저장</Text>
          <Text>{problems.length ? `아직 저장 못 함 — ${problems.length}개 남음` : '저장할 수 있음'}</Text>
          {showProblems || problems.length === 0
            ? problems.map((p) => <Text key={`${p.field}-${p.reason}`}>· [{p.step}] {p.reason}</Text>)
            : null}
          {saving ? <Text>저장 중… (다시 누르지 않아도 됨)</Text> : null}
          {error ? (
            <>
              <Text>
                에러: {isAppError(error) ? `${error.code} → 문구 "${ERROR_MESSAGES[error.code]}"${Object.keys(error.details).length ? ` · details ${JSON.stringify(error.details)}` : ''}` : String(error)}
              </Text>
              {isAppError(error) && error.code === 'VERSION_CONFLICT' ? <Button title="최신 내용 다시 불러오기" onPress={() => void reload()} /> : null}
              {isAppError(error) && error.code === 'NETWORK' ? (
                <Text>저장됐는지 확실하지 않음 — 보관소에서 먼저 확인하고 다시 누르기 (자동으로 다시 보내지 않음, 명세_차이 B-03)</Text>
              ) : null}
            </>
          ) : null}
          <DraftPanel draft={draft} editId={editId} />
          {/* 기록 모달 전체 닫기 (X). 쓴 내용이 있으면 record/_layout 이 "임시저장하고 나갈까요?" 를 묻는다 */}
          <Button title="기록 닫기 (X)" onPress={() => navigation.getParent()?.goBack()} />
        </View>
      }
    />
  );
}

// /record/saved — 나가는 길은 모두 finish: draft 를 지우고 기록 모달 전체를 닫고 이동
// 저장된 경험 id(?id=)로 나간다 (screens.ts 의 exits 는 MOCK_ID 라 여기서 바꿔 끼움)
export function RecordSavedStub() {
  const { finish } = useRecordFlow();
  const { id, summarize } = useLocalSearchParams<{ id?: string; summarize?: string }>();
  return (
    <ScreenStub
      id="recordSaved"
      extra={
        <View style={{ gap: 4 }}>
          <Text>저장된 경험: {id ?? '(id 없음)'}</Text>
          <Text>{summarize ? '한 줄·보강을 썼음 → 정리 확인 쪽이 맞음' : '한 줄·보강 안 씀 → 경험 상세 쪽이 맞음'}</Text>
        </View>
      }
      onExit={(exit, href) => {
        if (id && 'to' in exit && exit.to === 'experienceSummarize') finish({ pathname: '/experience/[id]/summarize', params: { id } });
        else if (id && 'to' in exit && exit.to === 'experience') finish({ pathname: '/experience/[id]', params: { id } });
        else finish(href);
        return true;
      }}
    />
  );
}
