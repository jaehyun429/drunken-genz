// /record/{step} — 기록 단계 view (지은님 프로토타입 REC-01~07 와이어프레임). 로직은 useRecordStep (12/29 로직·모양 분리, ROADMAP 2.9)
// 디자인(P4 M4-3)이 오면 이 파일만 갈아엎는다
import { type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api/AppError';
import { ERROR_MESSAGES } from '@/constants/errors';
import { SCREENS, type ScreenKey } from '@/navigation/screens';
import { Chip, TagBar, WIRE, WireButton } from '@/ui/wire';

import { RECORD_STEPS, type Draft, type RecordStep } from '../draft';
import { periodLabel, type RecordFields } from '../fields';
import { STEP_NAME } from '../step';
import { useRecordStep } from '../useRecordStep';

import { StepFields } from './StepFields';

export function RecordStepScreen({ id, step }: { id: ScreenKey; step: RecordStep }) {
  const r = useRecordStep(step);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={r.index === 0 ? '기록 닫기' : '이전 단계'} onPress={r.goBack} hitSlop={12}>
          <Text style={{ fontSize: 22, color: WIRE.ink }}>{r.index === 0 ? '✕' : '←'}</Text>
        </Pressable>
        <Text style={{ flex: 1, fontSize: 20, fontWeight: '700', color: WIRE.ink }}>{r.editId ? '기록 고치기' : '기록하기'}</Text>
        <Text style={{ color: WIRE.sub }}>
          {r.index + 1} / {r.total}
        </Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {r.editId && !r.loaded ? (
          <Text>
            {r.existing.isError ? `고칠 기록을 못 불러왔어요 (${isAppError(r.existing.error) ? r.existing.error.code : String(r.existing.error)})` : '고칠 기록 불러오는 중…'}
          </Text>
        ) : (
          <>
            {r.linkQuestion ? (
              <View style={{ backgroundColor: WIRE.soft, borderRadius: 10, padding: 12, gap: 4 }}>
                <Text style={{ fontSize: 13, color: WIRE.sub }}>이 질문에 답하는 기록이에요 — 저장하면 질문에 이어져요</Text>
                <Text style={{ color: WIRE.ink }}>{r.linkQuestion.text}</Text>
              </View>
            ) : null}
            <StepTags step={step} f={r.fields} />
            <StepFields
              step={step}
              f={r.fields}
              set={r.set}
              setAll={r.setAll}
              official={r.official}
              setOfficial={r.setOfficial}
            />
          </>
        )}
        {__DEV__ ? (
          <View style={{ gap: 6, marginTop: 24 }}>
            <Pressable onPress={r.toggleDev}>
              <Text style={{ color: WIRE.sub, fontSize: 12 }}>
                {r.devOpen ? '▾' : '▸'} 개발용 ({SCREENS[id].specId} · 저장 검사 {r.problems.length ? `${r.problems.length}개 남음` : '통과'})
              </Text>
            </Pressable>
            {r.devOpen ? (
              <>
                {r.problems.map((p) => (
                  <Text key={`${p.field}-${p.reason}`} style={{ fontSize: 12 }}>
                    · [{p.step}] {p.reason}
                  </Text>
                ))}
                <DraftPanel draft={r.draft} editId={r.editId} />
              </>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <View style={{ borderTopWidth: 1, borderColor: WIRE.line, padding: 16, gap: 8 }}>
        {r.saving ? <Text style={{ color: WIRE.sub }}>저장 중… (다시 누르지 않아도 돼요)</Text> : null}
        {r.error ? <SaveError error={r.error} onRetry={r.save} onReload={r.reload} /> : null}
        {r.stepHint ? <Text style={{ color: WIRE.sub, fontSize: 13 }}>{r.stepHint}</Text> : null}
        {r.missing.length ? (
          // 빠진 칸을 누르면 그 단계로 (12/27 — 중간 저장이 왜 안 되는지 모르고 막히던 문제)
          <View style={{ gap: 4 }}>
            <Text style={{ color: WIRE.sub, fontSize: 13 }}>저장하려면 이걸 채워 주세요</Text>
            {r.missing.map((p) => (
              <Pressable key={p.step} accessibilityRole="button" accessibilityLabel={`${STEP_NAME[p.step]} 채우러 가기`} onPress={() => r.goStep(p.step)}>
                <Text style={{ color: WIRE.ink, fontSize: 13, textDecorationLine: 'underline' }}>
                  {RECORD_STEPS.indexOf(p.step) + 1}단계 {STEP_NAME[p.step]} — {p.reason} ›
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {/* 수정 모드: 어느 단계에서든 저장 (한 칸만 고치러 들어오니까 — ROUTING R-3, 12/28 하영 제보 "수정이 안 됨") */}
        {r.editSaveButton ? (
          <View style={{ flexDirection: 'row' }}>
            <WireButton title={r.saving ? '저장 중…' : '저장하기'} kind="secondary" disabled={!r.canSave} onPress={r.save} />
          </View>
        ) : null}
        <BottomButtons step={step} ready={r.ready} canSave={r.canSave} onBack={r.goBack} onNext={r.goNext} onSave={r.save} />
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

// 위 회색 태그 (지금까지 고른 것). 2단계 "기록 태그" (REC-02), 3단계, 4단계부터 (REC-04)
function StepTags({ step, f }: { step: RecordStep; f: RecordFields }) {
  const status = f.status === 'in_progress' ? '진행 중' : '끝';
  if (step === 'activity') return null;
  if (step === 'genre') return <TagBar title="기록 태그" tags={[status, f.activityName.trim(), f.officialActivityId ? '공식 활동 연결됨' : '']} />;
  if (step === 'role') return <TagBar tags={[status, f.activityName.trim(), f.genre ?? '']} />;
  return <TagBar tags={[f.genre ?? '', f.type ?? '', f.role.trim(), periodLabel(f)]} />;
}

export function DraftPanel({ draft, editId }: { draft: Draft | null | undefined; editId?: string }) {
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
