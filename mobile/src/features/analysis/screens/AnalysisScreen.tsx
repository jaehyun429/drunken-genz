// /analysis — 분석 view (ANA-01). 로직은 useAnalysisScreen — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ANALYSIS_EDIT_MAX, ANALYSIS_MIN_RECORDS } from '@/constants/limits';
import type { Pattern } from '@/models';
import { Box, Field, Hint, LinkText, ScreenHeader, SubLabel, WIRE, WireButton } from '@/ui/wire';

import { useAnalysisScreen } from '../useAnalysisScreen';
import { criteriaStatus, criteriaTexts, feedbackLabel, patternText, reaskLabel } from '../view';

type S = ReturnType<typeof useAnalysisScreen>;

export function AnalysisScreen() {
  const s = useAnalysisScreen();
  const a = s.a;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="분석" onBack={s.back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {s.analysis.isPending ? <Text style={{ color: WIRE.sub }}>기록을 살펴보는 중이에요… 처음엔 30초쯤 걸릴 수 있어요</Text> : null}
        {s.loadError ? (
          <Box>
            <Hint>{s.loadError}</Hint>
            <WireButton title="다시 시도" kind="secondary" onPress={() => s.analysis.refetch()} />
          </Box>
        ) : null}
        {a?.locked ? (
          // 잠김: 화면 안에서 보여줌 (ROUTING ANA-01, redirect 안 함)
          <Box>
            <Text style={{ fontSize: 18, fontWeight: '700', color: WIRE.ink }}>기록이 {ANALYSIS_MIN_RECORDS}개 모이면 열려요</Text>
            <Text style={{ color: WIRE.sub }}>지금 {a.recordCount}개 · 경험과 회차 기록을 함께 세요</Text>
            <WireButton title="기록하기" onPress={s.newRecord} />
          </Box>
        ) : null}
        {a && !a.locked ? (
          <>
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: WIRE.ink }}>되풀이되는 선택</Text>
              <Text style={{ color: WIRE.sub }}>기록 {a.recordCount}개에서 두 번 이상 보인 것만 골랐어요</Text>
            </View>
            {a.hasNewRecords ? (
              <Box soft>
                <Text style={{ color: WIRE.ink }}>새 기록이 있어요. 다시 분석하면 새 기록까지 살펴봐요</Text>
                <WireButton title={s.busy ? '분석하는 중…' : '다시 분석하기'} kind="secondary" disabled={s.busy} onPress={s.reanalyze} />
              </Box>
            ) : null}
            {a.patterns.length === 0 ? <Hint>아직 되풀이되는 선택이 보이지 않아요. 기록이 쌓이면 다시 살펴볼게요</Hint> : null}
            {s.shown.map((p) => (
              <PatternCard key={p.id} p={p} s={s} />
            ))}
            {s.hiddenCount > 0 || s.showAll ? <LinkText title={s.showAll ? '접기' : `더보기 (${s.hiddenCount})`} onPress={s.toggleShowAll} /> : null}
            <CriteriaPart s={s} />
            {s.actionError ? <Hint>{s.actionError}</Hint> : null}
            {a.lastUpdated ? <Text style={{ fontSize: 12, color: WIRE.sub }}>마지막 분석 {a.lastUpdated.slice(0, 10)}</Text> : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function PatternCard({ p, s }: { p: Pattern; s: S }) {
  const reask = reaskLabel(p);
  const status = s.reopened.includes(p.id) ? null : feedbackLabel(p);
  const editing = s.editing?.target === p.id;
  return (
    <Box>
      {reask ? <Text style={{ fontSize: 13, fontWeight: '600', color: '#5B78B5' }}>{reask}</Text> : null}
      <Text style={{ fontSize: 17, fontWeight: '600', color: WIRE.ink }}>{patternText(p)}</Text>
      <SubLabel>근거 {p.evidence.length}개</SubLabel>
      {p.evidence.map((e) => (
        <LinkText key={`${e.experienceId}-${e.logId ?? ''}`} title={`${e.activityName}${e.logDate ? ` · ${e.logDate} 회차` : ''} ›`} onPress={() => s.openEvidence(e.experienceId)} />
      ))}
      {editing ? (
        <EditBox s={s} />
      ) : status ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ color: WIRE.sub }}>{status}</Text>
          <LinkText title="응답 바꾸기" onPress={() => s.reopen(p.id)} />
        </View>
      ) : (
        <Answers
          disabled={s.busy}
          onYes={() => s.respond(p.id, 'yes')}
          onEdit={() => s.startEdit(p.id, patternText(p))}
          onNo={() => s.respond(p.id, 'no')}
          onLater={() => s.respond(p.id, 'later')}
        />
      )}
    </Box>
  );
}

// ANA-01-④ 선택 기준 문장 (12/28 서버 임시 기준)
function CriteriaPart({ s }: { s: S }) {
  const c = s.a!.criteria;
  const t = criteriaTexts(c);
  if (!t.exists) return null; // 패턴 2개 미만이거나 못 찾음 → 칸 자체를 안 보임
  const status = s.reopened.includes('criteria') ? null : criteriaStatus(c);
  const editing = s.editing?.target === 'criteria';
  return (
    <Box soft>
      <Text style={{ fontSize: 18, fontWeight: '700', color: WIRE.ink }}>나의 선택 기준</Text>
      {t.private ? <Text style={{ fontSize: 16, color: WIRE.ink }}>{t.private}</Text> : null}
      {t.public ? (
        <>
          <SubLabel>공개용 문장 (내보내기에 쓰여요)</SubLabel>
          <Text style={{ color: WIRE.ink }}>{t.public}</Text>
        </>
      ) : null}
      {editing ? (
        <EditBox s={s} withPublic={t.public != null} />
      ) : status && !c.reask ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ flex: 1, color: WIRE.sub }}>{status}</Text>
          <LinkText title="응답 바꾸기" onPress={() => s.reopen('criteria')} />
        </View>
      ) : (
        <>
          {status ? <Text style={{ fontSize: 13, fontWeight: '600', color: '#5B78B5' }}>{status}</Text> : null}
          <Answers
            disabled={s.busy}
            onYes={() => s.respondCriteria('yes')}
            onEdit={() => s.startEdit('criteria', t.private ?? '', t.public ?? undefined)}
            onNo={s.retryCriteria}
            noLabel={`아니에요 (새 문장 ${c.retryLeft}번 남음)`}
            noDisabled={c.retryLeft <= 0}
            onLater={() => s.respondCriteria('later')}
          />
        </>
      )}
    </Box>
  );
}

function Answers(props: { disabled: boolean; onYes: () => void; onEdit: () => void; onNo: () => void; onLater: () => void; noLabel?: string; noDisabled?: boolean }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <WireButton title="맞아요" disabled={props.disabled} onPress={props.onYes} />
        </View>
        <View style={{ flex: 1 }}>
          <WireButton title="수정할게요" kind="secondary" disabled={props.disabled} onPress={props.onEdit} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <WireButton title={props.noLabel ?? '아니에요'} kind="secondary" disabled={props.disabled || props.noDisabled} onPress={props.onNo} />
        </View>
        <View style={{ flex: 1 }}>
          <WireButton title="아직 모르겠어요" kind="secondary" disabled={props.disabled} onPress={props.onLater} />
        </View>
      </View>
    </View>
  );
}

function EditBox({ s, withPublic }: { s: S; withPublic?: boolean }) {
  const e = s.editing!;
  return (
    <View style={{ gap: 8 }}>
      <Field value={e.text} onChangeText={s.setEditText} maxLength={ANALYSIS_EDIT_MAX} placeholder={`${ANALYSIS_EDIT_MAX}자까지`} invalid={!!s.editError} />
      {withPublic ? <Field value={e.publicText ?? ''} onChangeText={s.setEditPublicText} maxLength={ANALYSIS_EDIT_MAX} placeholder="공개용 문장" /> : null}
      {s.editError ? <Hint>{s.editError}</Hint> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <WireButton title="저장" disabled={s.busy} onPress={s.saveEdit} />
        </View>
        <View style={{ flex: 1 }}>
          <WireButton title="취소" kind="secondary" onPress={s.cancelEdit} />
        </View>
      </View>
    </View>
  );
}
