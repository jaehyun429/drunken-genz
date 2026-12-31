// /record/{step} — 기록 단계 view (REC-01~07). 로직은 useRecordStep (12/29 로직·모양 분리, ROADMAP 2.9)
// 기록 화면은 아직 시안이 없어 부품·토큰으로만 정리 (P3 12/31). 시안이 오면 이 파일만 바꾼다
import { Pressable, View } from 'react-native';

import { isAppError } from '@/api/AppError';
import { BottomCta, Gutter, Header, ProgressStepper, Screen, ScreenFooter, ScreenScroll, Stack, Surface, TagRow, TextButton, Txt } from '@/components';
import { ERROR_MESSAGES } from '@/constants/errors';
import { SCREENS, type ScreenKey } from '@/navigation/screens';

import { RECORD_STEPS, type Draft, type RecordStep } from '../draft';
import { periodLabel, type RecordFields } from '../fields';
import { STEP_NAME } from '../step';
import { useRecordStep } from '../useRecordStep';

import { StepFields } from './StepFields';

export function RecordStepScreen({ id, step }: { id: ScreenKey; step: RecordStep }) {
  const r = useRecordStep(step);
  const first = r.index === 0;
  return (
    <Screen>
      <Header title={r.editId ? '기록 고치기' : '기록하기'} onBack={r.goBack} backIcon={first ? 'close' : 'chevron-left'} backLabel={first ? '기록 닫기' : '이전 단계'} />
      <Gutter>
        <ProgressStepper label={STEP_NAME[step]} step={r.index + 1} total={r.total} />
      </Gutter>
      <ScreenScroll gap={5}>
        {r.editId && !r.loaded ? (
          <Txt color="secondary">
            {r.existing.isError ? `고칠 기록을 못 불러왔어요 (${isAppError(r.existing.error) ? r.existing.error.code : String(r.existing.error)})` : '고칠 기록 불러오는 중…'}
          </Txt>
        ) : (
          <>
            {r.linkQuestion ? (
              <Surface tone="blue" gap={1}>
                <Txt variant="detailM">이 질문에 답하는 기록이에요 — 저장하면 질문에 이어져요</Txt>
                <Txt variant="bodyB">{r.linkQuestion.text}</Txt>
              </Surface>
            ) : null}
            <StepTags step={step} f={r.fields} />
            <StepFields step={step} f={r.fields} set={r.set} setAll={r.setAll} official={r.official} setOfficial={r.setOfficial} />
          </>
        )}
        {__DEV__ ? (
          <Stack gap={1}>
            <Pressable accessibilityRole="button" onPress={r.toggleDev}>
              <Txt variant="detailM" color="secondary">
                {r.devOpen ? '▾' : '▸'} 개발용 ({SCREENS[id].specId} · 저장 검사 {r.problems.length ? `${r.problems.length}개 남음` : '통과'})
              </Txt>
            </Pressable>
            {r.devOpen ? (
              <>
                {r.problems.map((p) => (
                  <Txt key={`${p.field}-${p.reason}`} variant="detailM">
                    · [{p.step}] {p.reason}
                  </Txt>
                ))}
                <DraftPanel draft={r.draft} editId={r.editId} />
              </>
            ) : null}
          </Stack>
        ) : null}
      </ScreenScroll>

      <ScreenFooter>
        {r.saving || r.error || r.stepHint || r.missing.length ? (
          <Gutter gap={2}>
            {r.saving ? <Txt color="secondary">저장 중… (다시 누르지 않아도 돼요)</Txt> : null}
            {r.error ? <SaveError error={r.error} onRetry={r.save} onReload={r.reload} /> : null}
            {r.stepHint ? <Txt variant="detailM" color="secondary">{r.stepHint}</Txt> : null}
            {r.missing.length ? (
              // 빠진 칸을 누르면 그 단계로 (12/27 — 중간 저장이 왜 안 되는지 모르고 막히던 문제)
              <View>
                <Txt variant="detailM" color="secondary">저장하려면 이걸 채워 주세요</Txt>
                {r.missing.map((p) => (
                  <TextButton
                    key={p.step}
                    size="small"
                    showChevron
                    label={`${RECORD_STEPS.indexOf(p.step) + 1}단계 ${STEP_NAME[p.step]} — ${p.reason}`}
                    accessibilityLabel={`${STEP_NAME[p.step]} 채우러 가기`}
                    onPress={() => r.goStep(p.step)}
                  />
                ))}
              </View>
            ) : null}
          </Gutter>
        ) : null}
        {/* 수정 모드: 어느 단계에서든 저장 (한 칸만 고치러 들어오니까 — ROUTING R-3, 12/28 하영 제보 "수정이 안 됨") */}
        {r.editSaveButton ? <BottomCta secondary={{ label: r.saving ? '저장 중…' : '저장하기', disabled: !r.canSave, onPress: r.save }} /> : null}
        <StepButtons step={step} ready={r.ready} canSave={r.canSave} onBack={r.goBack} onNext={r.goNext} onSave={r.save} />
      </ScreenFooter>
    </Screen>
  );
}

// 단계별 아래 버튼 (프로토타입): 1 다음 / 2·3 이전·다음 / 4 저장하기·다음 / 5·6 건너뛰기·다음 / 7 저장하기
// ROUTING 4.3 "4단계 이후 어느 단계에서든 저장" — 5·6단계는 프로토타입에 저장 버튼이 없어서 작은 글자 버튼으로 남김 (하영 확인 대기)
function StepButtons({ step, ready, canSave, onBack, onNext, onSave }: { step: RecordStep; ready: boolean; canSave: boolean; onBack: () => void; onNext: () => void; onSave: () => void }) {
  switch (step) {
    case 'activity':
      return <BottomCta primary={{ label: '다음', disabled: !ready, onPress: onNext }} />;
    case 'genre':
    case 'role':
      return <BottomCta secondary={{ label: '이전', onPress: onBack }} primary={{ label: '다음', disabled: !ready, onPress: onNext }} />;
    case 'did':
      return <BottomCta secondary={{ label: '저장하기', disabled: !canSave, onPress: onSave }} primary={{ label: '다음', onPress: onNext }} />;
    case 'conditions':
    case 'feelings':
      return (
        <View>
          <BottomCta secondary={{ label: '건너뛰기', onPress: onNext }} primary={{ label: '다음', onPress: onNext }} />
          <Stack row justify="center">
            <TextButton label="지금 저장하기" disabled={!canSave} onPress={onSave} />
          </Stack>
        </View>
      );
    case 'one-liner':
      return <BottomCta primary={{ label: '저장하기', disabled: !canSave, onPress: onSave }} />;
  }
}

// 지금까지 고른 것. 2단계 "기록 태그" (REC-02), 3단계, 4단계부터 (REC-04)
function StepTags({ step, f }: { step: RecordStep; f: RecordFields }) {
  const status = f.status === 'in_progress' ? '진행 중' : '끝';
  if (step === 'activity') return null;
  if (step === 'genre') return <TagRow title="기록 태그" tags={[status, f.activityName.trim(), f.officialActivityId ? '공식 활동 연결됨' : '']} />;
  if (step === 'role') return <TagRow tags={[status, f.activityName.trim(), f.genre ?? '']} />;
  return <TagRow tags={[f.genre ?? '', f.type ?? '', f.role.trim(), periodLabel(f)]} />;
}

export function DraftPanel({ draft, editId }: { draft: Draft | null | undefined; editId?: string }) {
  return (
    <Stack gap={1}>
      <Txt variant="bodyB">draft ({editId ? `수정 모드 ${editId} — 폰에 안 남김` : '새 기록 — 폰에 7일'})</Txt>
      {draft ? (
        <>
          <Txt>마지막 단계: {draft.lastStep}</Txt>
          <Txt>마지막 수정: {new Date(draft.savedAt).toLocaleString()}</Txt>
          <Txt>채운 칸: {Object.keys(draft.fields).length ? JSON.stringify(draft.fields) : '없음'}</Txt>
        </>
      ) : (
        <Txt>없음</Txt>
      )}
    </Stack>
  );
}

function SaveError({ error, onRetry, onReload }: { error: unknown; onRetry: () => void; onReload: () => void }) {
  const code = isAppError(error) ? error.code : null;
  return (
    <Stack gap={1}>
      <Txt color="error" accessibilityLiveRegion="polite">저장하지 못했어요. 쓴 내용은 폰에 남아 있어요. ({code ? ERROR_MESSAGES[code] : String(error)})</Txt>
      {code === 'NETWORK' ? (
        // 응답만 끊기고 실제로는 저장됐을 수 있음 — 자동으로 다시 보내지 않음 (명세_차이 B-03)
        <Txt variant="detailM" color="secondary">저장됐는지 확실하지 않아요 — 보관소에서 먼저 확인한 뒤 다시 시도해 주세요</Txt>
      ) : null}
      {code === 'VERSION_CONFLICT' ? <TextButton label="최신 내용 다시 불러오기" onPress={onReload} /> : <TextButton label="다시 시도" onPress={onRetry} />}
      {__DEV__ && isAppError(error) && Object.keys(error.details).length ? (
        <Txt variant="detailM" color="secondary">details {JSON.stringify(error.details)}</Txt>
      ) : null}
    </Stack>
  );
}
