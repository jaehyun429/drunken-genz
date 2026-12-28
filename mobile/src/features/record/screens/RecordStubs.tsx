// 기록 플로우의 뼈대 화면들 (ROUTING 4.3). ScreenStub 에 draft 상태와 동작을 붙인 것.
// 디자인이 오면 이 파일의 화면들이 진짜 기록 화면으로 바뀐다 (P4 M4-3)
import { Redirect, router, useFocusEffect, useNavigation, type Href } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Button, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { repos } from '@/api';
import { isAppError } from '@/api/AppError';
import { useSession } from '@/auth/session';
import { ERROR_MESSAGES } from '@/constants/errors';
import { useMyExperience } from '@/features/archive/hooks';
import { ScreenStub } from '@/navigation/ScreenStub';
import { SCREENS, type ScreenKey } from '@/navigation/screens';

import { RECORD_STEPS, hasContent, isDraftExpired, type Draft, type RecordStep } from '../draft';
import { useDraftHydrated, useDraftStore } from '../draftStore';
import { fieldsFromExperience, periodLabel, readFields, stepReady, validateForSave, type RecordFields } from '../fields';
import { useCreateExperience, useUpdateExperience } from '../hooks';
import { useRecordFlow } from '../RecordFlow';
import { LINK_QUESTION_KEY, readLinkQuestion } from '../startForQuestion';

import { OFFICIAL_PICK_KEY, StepFields, type OfficialPick } from './StepFields';
import { Chip, TagBar, WIRE, WireButton } from '@/ui/wire';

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

// /record/{step} — 지은님 프로토타입 REC-01~07 모양 (와이어프레임, 12/27). 단계를 열면 lastStep 을 남기고, 칸 입력·다음·저장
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
  const [devOpen, setDevOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      touchStep(step, editId);
    }, [touchStep, step, editId]),
  );

  // 수정 모드: 저장된 경험으로 칸을 한 번 채운다 (버전 확인용 updated_at 도 같이)
  const existing = useMyExperience(editId);
  const loaded = !editId || draft?.fields[BASE_UPDATED_AT] !== undefined;
  useEffect(() => {
    if (editId && !loaded && existing.data) {
      setFields({ ...fieldsFromExperience(existing.data), [BASE_UPDATED_AT]: existing.data.updatedAt }, editId);
    }
  }, [editId, loaded, existing.data, setFields]);

  const fields = readFields(draft?.fields ?? {});
  const official = readOfficialPick(draft?.fields[OFFICIAL_PICK_KEY]);
  // 탐색 "새 기록 남기기"에서 왔으면 그 질문 (EXP-01b-③). 새 기록만
  const linkQuestion = editId ? null : readLinkQuestion(draft?.fields[LINK_QUESTION_KEY]);
  const { userId } = useSession();
  const problems = validateForSave(fields);
  const set = <K extends keyof RecordFields>(key: K, value: RecordFields[K]) => setField(key, value, editId);
  const error = create.error ?? update.error;

  const index = RECORD_STEPS.indexOf(step);
  const next = RECORD_STEPS[index + 1];
  const canSave = problems.length === 0 && !saving;
  const closeFlow = () => navigation.getParent()?.goBack(); // 쓴 내용이 있으면 record/_layout 이 "임시저장하고 나갈까요?"
  const goBack = () => {
    if (index === 0) closeFlow();
    else if (router.canGoBack()) router.back();
    else router.replace(stepHref(RECORD_STEPS[index - 1], editId));
  };
  const goNext = () => {
    if (next) router.push(stepHref(next, editId));
  };

  // 저장: 검사 → insert/update → draft 지우고 저장 완료로. 실패하면 draft 는 폰에 그대로 (REC-07-④ "기기에 보관하고 다시 시도")
  const save = () => {
    if (saving || problems.length) return; // 저장 중 다시 누름 무시 (두 번 저장 방지)
    const summarize = !!fields.oneLiner.trim() || Object.values(fields.didNotes).some((n) => n.trim());
    const done = (experienceId: string) => {
      // 탐색에서 누른 질문에 자동 연결 → 탐색에서 '해봤어요 ✓'. 실패해도 저장은 끝난 것 (연결은 탐색에서 다시 할 수 있음)
      if (linkQuestion && userId) {
        repos.myQuestions
          .update({ userId, id: linkQuestion.id, patch: { linkedExperienceId: experienceId } })
          .catch((e: unknown) => console.warn('[질문 자동 연결 실패]', isAppError(e) ? e.code : e));
      }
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

  const stepProblems = problems.filter((p) => p.step === step);
  const saveStep = index >= RECORD_STEPS.indexOf('did');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={index === 0 ? '기록 닫기' : '이전 단계'} onPress={goBack} hitSlop={12}>
          <Text style={{ fontSize: 22, color: WIRE.ink }}>{index === 0 ? '✕' : '←'}</Text>
        </Pressable>
        <Text style={{ flex: 1, fontSize: 20, fontWeight: '700', color: WIRE.ink }}>{editId ? '기록 고치기' : '기록하기'}</Text>
        <Text style={{ color: WIRE.sub }}>
          {index + 1} / {RECORD_STEPS.length}
        </Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {editId && !loaded ? (
          <Text>
            {existing.isError ? `고칠 기록을 못 불러왔어요 (${isAppError(existing.error) ? existing.error.code : String(existing.error)})` : '고칠 기록 불러오는 중…'}
          </Text>
        ) : (
          <>
            {linkQuestion ? (
              <View style={{ backgroundColor: WIRE.soft, borderRadius: 10, padding: 12, gap: 4 }}>
                <Text style={{ fontSize: 13, color: WIRE.sub }}>이 질문에 답하는 기록이에요 — 저장하면 질문에 이어져요</Text>
                <Text style={{ color: WIRE.ink }}>{linkQuestion.text}</Text>
              </View>
            ) : null}
            <StepTags step={step} f={fields} />
            <StepFields
              step={step}
              f={fields}
              set={set}
              setAll={(all) => setFields(all, editId)}
              official={official}
              setOfficial={(pick) => setField(OFFICIAL_PICK_KEY, pick, editId)}
            />
          </>
        )}
        {__DEV__ ? (
          <View style={{ gap: 6, marginTop: 24 }}>
            <Pressable onPress={() => setDevOpen((o) => !o)}>
              <Text style={{ color: WIRE.sub, fontSize: 12 }}>
                {devOpen ? '▾' : '▸'} 개발용 ({SCREENS[id].specId} · 저장 검사 {problems.length ? `${problems.length}개 남음` : '통과'})
              </Text>
            </Pressable>
            {devOpen ? (
              <>
                {problems.map((p) => (
                  <Text key={`${p.field}-${p.reason}`} style={{ fontSize: 12 }}>
                    · [{p.step}] {p.reason}
                  </Text>
                ))}
                <DraftPanel draft={draft} editId={editId} />
              </>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <View style={{ borderTopWidth: 1, borderColor: WIRE.line, padding: 16, gap: 8 }}>
        {saving ? <Text style={{ color: WIRE.sub }}>저장 중… (다시 누르지 않아도 돼요)</Text> : null}
        {error ? <SaveError error={error} onRetry={save} onReload={() => void reload()} /> : null}
        {!saveStep && !editId && stepProblems.length && hasTyped(step, fields) ? <Text style={{ color: WIRE.sub, fontSize: 13 }}>{stepProblems[0].reason}</Text> : null}
        {(saveStep || editId) && problems.length ? (
          // 빠진 칸을 누르면 그 단계로 (12/27 — 중간 저장이 왜 안 되는지 모르고 막히던 문제)
          <View style={{ gap: 4 }}>
            <Text style={{ color: WIRE.sub, fontSize: 13 }}>저장하려면 이걸 채워 주세요</Text>
            {uniqueSteps(problems).map((p) => (
              <Pressable key={p.step} accessibilityRole="button" accessibilityLabel={`${STEP_NAME[p.step]} 채우러 가기`} onPress={() => router.navigate(stepHref(p.step, editId))}>
                <Text style={{ color: WIRE.ink, fontSize: 13, textDecorationLine: 'underline' }}>
                  {RECORD_STEPS.indexOf(p.step) + 1}단계 {STEP_NAME[p.step]} — {p.reason} ›
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {/* 수정 모드: 어느 단계에서든 저장 (한 칸만 고치러 들어오니까 — ROUTING R-3, 12/28 하영 제보 "수정이 안 됨") */}
        {editId && !saveStep ? (
          <View style={{ flexDirection: 'row' }}>
            <WireButton title={saving ? '저장 중…' : '저장하기'} kind="secondary" disabled={!canSave} onPress={save} />
          </View>
        ) : null}
        <BottomButtons step={step} ready={stepReady(step, fields)} canSave={canSave} onBack={goBack} onNext={goNext} onSave={save} />
      </View>
    </SafeAreaView>
  );
}

// 단계별 아래 버튼 (프로토타입): 1 다음 / 2·3 이전·다음 / 4 저장하기·다음 / 5·6 건너뛰기·다음 / 7 저장하기
// ROUTING 4.3 "4단계 이후 어느 단계에서든 저장" — 5·6단계는 프로토타입에 저장 버튼이 없어서 작은 글자 버튼으로 남김 (하영 확인 대기)
function BottomButtons({ step, ready, canSave, onBack, onNext, onSave }: { step: RecordStep; ready: boolean; canSave: boolean; onBack: () => void; onNext: () => void; onSave: () => void }) {
  const row = (children: ReactNode) => <View style={{ flexDirection: 'row', gap: 10 }}>{children}</View>;
  switch (step) {
    case 'activity':
      return row(<WireButton title="다음" disabled={!ready} onPress={onNext} />);
    case 'genre':
    case 'role':
      return row(
        <>
          <WireButton title="이전" kind="secondary" onPress={onBack} />
          <WireButton title="다음" disabled={!ready} onPress={onNext} />
        </>,
      );
    case 'did':
      return row(
        <>
          <WireButton title="저장하기" kind="secondary" disabled={!canSave} onPress={onSave} />
          <WireButton title="다음" onPress={onNext} />
        </>,
      );
    case 'conditions':
    case 'feelings':
      return (
        <View style={{ gap: 8 }}>
          {row(
            <>
              <WireButton title="건너뛰기" kind="secondary" onPress={onNext} />
              <WireButton title="다음" onPress={onNext} />
            </>,
          )}
          <Pressable accessibilityRole="button" disabled={!canSave} onPress={onSave} style={{ alignSelf: 'center', opacity: canSave ? 1 : 0.35 }}>
            <Text style={{ color: WIRE.sub, textDecorationLine: 'underline' }}>지금 저장하기</Text>
          </Pressable>
        </View>
      );
    case 'one-liner':
      return row(<WireButton title="저장하기" disabled={!canSave} onPress={onSave} />);
  }
}

const STEP_NAME: Record<RecordStep, string> = {
  activity: '활동',
  genre: '분야',
  role: '역할·기간',
  did: '주로 한 일',
  conditions: '조건',
  feelings: '상황·감정',
  'one-liner': '한 줄',
};

// 단계마다 첫 문제 하나만
function uniqueSteps<T extends { step: RecordStep }>(problems: T[]): T[] {
  return problems.filter((p, i) => problems.findIndex((q) => q.step === p.step) === i);
}

// 1~3단계: 손대기 전엔 빨간 안내를 안 띄움 (빈 화면부터 "2~40자" 가 보이지 않게)
function hasTyped(step: RecordStep, f: RecordFields): boolean {
  if (step === 'activity') return !!f.activityName;
  if (step === 'role') return !!(f.role || f.periodStart || f.periodEnd);
  return false;
}

// 위 회색 태그 (지금까지 고른 것). 2단계 "기록 태그" (REC-02), 3단계, 4단계부터 (REC-04)
function StepTags({ step, f }: { step: RecordStep; f: RecordFields }) {
  const status = f.status === 'in_progress' ? '진행 중' : '끝';
  if (step === 'activity') return null;
  if (step === 'genre') return <TagBar title="기록 태그" tags={[status, f.activityName.trim(), f.officialActivityId ? '공식 활동 연결됨' : '']} />;
  if (step === 'role') return <TagBar tags={[status, f.activityName.trim(), f.genre ?? '']} />;
  return <TagBar tags={[f.genre ?? '', f.type ?? '', f.role.trim(), periodLabel(f)]} />;
}

function readOfficialPick(raw: unknown): OfficialPick | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  return typeof r.name === 'string' ? { name: r.name, genre: typeof r.genre === 'string' ? r.genre : null, type: typeof r.type === 'string' ? r.type : null } : null;
}

function SaveError({ error, onRetry, onReload }: { error: unknown; onRetry: () => void; onReload: () => void }) {
  const code = isAppError(error) ? error.code : null;
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: WIRE.ink }}>저장하지 못했어요. 쓴 내용은 폰에 남아 있어요. ({code ? ERROR_MESSAGES[code] : String(error)})</Text>
      {code === 'NETWORK' ? (
        // 응답만 끊기고 실제로는 저장됐을 수 있음 — 자동으로 다시 보내지 않음 (명세_차이 B-03)
        <Text style={{ color: WIRE.sub, fontSize: 13 }}>저장됐는지 확실하지 않아요 — 보관소에서 먼저 확인한 뒤 다시 시도해 주세요</Text>
      ) : null}
      {code === 'VERSION_CONFLICT' ? <Chip label="최신 내용 다시 불러오기" onPress={onReload} /> : <Chip label="다시 시도" onPress={onRetry} />}
      {__DEV__ && isAppError(error) && Object.keys(error.details).length ? (
        <Text style={{ fontSize: 12, color: WIRE.sub }}>details {JSON.stringify(error.details)}</Text>
      ) : null}
    </View>
  );
}
