// /analysis — 분석 view (ANA-01). 로직은 useAnalysisScreen. 시안 없음 — 부품·토큰으로 (P3 12/31)
import { ButtonRow, Header, LabeledText, Result, Screen, ScreenScroll, SegmentedControl, Skeleton, Stack, Surface, TextArea, TextButton, ToggleRow, Txt } from '@/components';
import { ANALYSIS_EDIT_MAX, ANALYSIS_MIN_RECORDS } from '@/constants/limits';
import type { Pattern } from '@/models';

import { useAnalysisScreen } from '../useAnalysisScreen';
import { AI_SCOPE, criteriaRetryLabel, criteriaStatus, criteriaTexts, feedbackLabel, patternText, reaskLabel } from '../view';

type S = ReturnType<typeof useAnalysisScreen>;

export function AnalysisScreen() {
  const s = useAnalysisScreen();
  const a = s.a;
  return (
    <Screen>
      <Header title="분석" onBack={s.back} />
      <ScreenScroll gap={5}>
        {s.analysis.isPending ? (
          <>
            <Txt color="secondary">기록을 살펴보는 중이에요… 처음엔 30초쯤 걸릴 수 있어요</Txt>
            <Skeleton />
          </>
        ) : null}
        {s.loadError ? <Result type="error" title="분석을 못 불러왔어요" description={s.loadError} action={{ label: '다시 시도', onPress: () => void s.analysis.refetch() }} /> : null}
        {a?.locked ? (
          // 잠김: 화면 안에서 보여줌 (ROUTING ANA-01, redirect 안 함)
          <Result
            icon="lock"
            title={`기록이 ${ANALYSIS_MIN_RECORDS}개 모이면 열려요`}
            description={`지금 ${a.recordCount}개 · 경험과 회차 기록을 함께 세요`}
            action={{ label: '기록하기', onPress: s.newRecord }}
          />
        ) : null}
        {a && !a.locked ? (
          <>
            {/* ANA-01-① AI 사용 범위 배너 + 자세히(ANA-01a) */}
            <Surface tone="blue">
              <Txt>{AI_SCOPE.summary(a.recordCount)}</Txt>
              <TextButton size="small" label={s.scopeOpen ? '접기' : '자세히'} accessibilityLabel={s.scopeOpen ? 'AI가 읽은 것 접기' : 'AI가 읽은 것 자세히'} onPress={s.toggleScope} />
              {s.scopeOpen ? (
                <Stack gap={3}>
                  <ScopeList title="읽은 것" items={AI_SCOPE.used} />
                  <ScopeList title="읽지 않은 것" items={AI_SCOPE.unused} />
                  {/* TODO(기획·재현): 원문을 분석에서 빼는 옵션 (ANA-01a-①) — 서버에 옵션 없음 */}
                </Stack>
              ) : null}
            </Surface>
            <Stack gap={1}>
              <Txt variant="heading3B" accessibilityRole="header">되풀이되는 선택</Txt>
              <Txt color="secondary">기록 {a.recordCount}개에서 두 번 이상 보인 것만 골랐어요</Txt>
            </Stack>
            {a.hasNewRecords ? (
              <Surface tone="blue" gap={3}>
                <Txt>새 기록이 있어요. 다시 분석하면 새 기록까지 살펴봐요</Txt>
                <ButtonRow secondary={{ label: s.busy ? '분석하는 중…' : '다시 분석하기', disabled: s.busy, onPress: s.reanalyze }} />
              </Surface>
            ) : null}
            {a.patterns.length === 0 ? <Txt color="secondary">아직 되풀이되는 선택이 보이지 않아요. 기록이 쌓이면 다시 살펴볼게요</Txt> : null}
            {s.shown.map((p) => (
              <PatternCard key={p.id} p={p} s={s} />
            ))}
            {s.hiddenCount > 0 || s.showAll ? <TextButton label={s.showAll ? '접기' : `더보기 (${s.hiddenCount})`} onPress={s.toggleShowAll} /> : null}
            <CriteriaPart s={s} />
            <NextPart s={s} />
            {s.actionError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{s.actionError}</Txt> : null}
            {a.lastUpdated ? <Txt variant="detailM" color="secondary">마지막 분석 {a.lastUpdated.slice(0, 10)}</Txt> : null}
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}

function ScopeList({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <Stack gap={1}>
      <Txt variant="detailB" color="secondary">{title}</Txt>
      {items.map((t) => (
        <Txt key={t}>· {t}</Txt>
      ))}
    </Stack>
  );
}

// 응답한 뒤 한 줄: 상태 + 바꾸기
function Answered({ text, onReopen }: { text: string; onReopen: () => void }) {
  return (
    <Stack row gap={3} align="center">
      <Txt variant="detailM" color="secondary" flex>{text}</Txt>
      <TextButton size="small" label="응답 바꾸기" onPress={onReopen} />
    </Stack>
  );
}

function PatternCard({ p, s }: { p: Pattern; s: S }) {
  const reask = reaskLabel(p);
  const status = s.reopened.includes(p.id) ? null : feedbackLabel(p);
  const editing = s.editing?.target === p.id;
  return (
    <Surface gap={3}>
      <Stack gap={1}>
        {reask ? <Txt variant="detailB" color="brand">{reask}</Txt> : null}
        <Txt variant="heading4B">{patternText(p)}</Txt>
        {p.editedText ? <Txt variant="detailM" color="secondary">직접 수정</Txt> : null}
      </Stack>
      <Stack gap={1}>
        <Txt variant="detailB" color="secondary">근거 {p.evidence.length}개</Txt>
        {p.evidence.map((e) => (
          <TextButton key={`${e.experienceId}-${e.logId ?? ''}`} label={`${e.activityName}${e.logDate ? ` · ${e.logDate} 회차` : ''}`} showChevron onPress={() => s.openEvidence(e.experienceId)} />
        ))}
      </Stack>
      {editing ? (
        <EditBox s={s} />
      ) : status ? (
        <Answered text={status} onReopen={() => s.reopen(p.id)} />
      ) : (
        <Answers
          disabled={s.busy}
          onYes={() => s.respond(p.id, 'yes')}
          onEdit={() => s.startEdit(p.id, patternText(p))}
          onNo={() => s.respond(p.id, 'no')}
          onLater={() => s.respond(p.id, 'later')}
        />
      )}
    </Surface>
  );
}

// ANA-01-④ 선택 기준 문장 (12/28 서버 임시 기준)
function CriteriaPart({ s }: { s: S }) {
  const c = s.a!.criteria;
  const t = criteriaTexts(c);
  if (!t.exists)
    // 패턴 2개 미만이거나 못 찾음 → 칸 없음. 방금 '아니에요'로 새 문장을 못 찾았으면 안내만 (ANA-01-④)
    return s.retryEmpty ? (
      <Surface tone="blue">
        <Txt color="secondary">지금 기록으로는 새 문장을 만들기 어려워요. 기록이 늘면 다시 만들어요</Txt>
      </Surface>
    ) : null;
  const status = s.reopened.includes('criteria') ? null : criteriaStatus(c);
  const editing = s.editing?.target === 'criteria';
  const edited = s.criteriaTab === 'private' ? c.editedPrivate : c.editedPublic;
  return (
    <Stack gap={3}>
      <Txt variant="heading3B" accessibilityRole="header">나의 선택 기준</Txt>
      {/* 나만 보기 / 공개용 (ANA-01-④). 공개용은 내보내기의 '공개용 분석 문장'에 쓰임 */}
      <SegmentedControl
        items={[
          { key: 'private', label: '나만 보기' },
          { key: 'public', label: '공개용' },
        ]}
        selected={s.criteriaTab}
        onChange={(key) => s.setCriteriaTab(key === 'public' ? 'public' : 'private')}
      />
      <Surface gap={3}>
        <Txt variant="heading4B">{(s.criteriaTab === 'private' ? t.private : t.public) ?? '이 문장은 아직 없어요'}</Txt>
        <Txt variant="detailM" color="secondary">
          {[edited ? '직접 수정' : null, criteriaRetryLabel(c), s.criteriaTab === 'public' ? '공개 전에 다시 확인해요 · 내보내기에 쓰여요' : null].filter(Boolean).join(' · ')}
        </Txt>
        {editing ? (
          <EditBox s={s} withPublic={t.public != null} />
        ) : status && !c.reask ? (
          <Answered text={status} onReopen={() => s.reopen('criteria')} />
        ) : (
          <>
            {status ? <Txt variant="detailB" color="brand">{status}</Txt> : null}
            <Answers
              disabled={s.busy}
              onYes={() => s.respondCriteria('yes')}
              onEdit={() => s.startEdit('criteria', t.private ?? '', t.public ?? undefined)}
              onNo={s.retryCriteria}
              noLabel="아니에요 (새 문장)"
              noDisabled={c.retryLeft <= 0}
              onLater={() => s.respondCriteria('later')}
            />
          </>
        )}
        {/* 확인한 공개용 문장만, 기본은 안 넣음 (POL-37) */}
        {s.criteriaTab === 'public' && s.profileSentence && !editing ? (
          <>
            <ToggleRow label="내 프로필에 넣기" sub={s.profileSentence.sub} value={s.profileSentence.on} onChange={s.profileSentence.set} disabled={s.profileSentence.busy || s.busy} />
            {s.profileSentence.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{s.profileSentence.error}</Txt> : null}
          </>
        ) : null}
      </Surface>
    </Stack>
  );
}

// ANA-01-⑤ 다음에 해볼 것: 담은 질문 + 관련 경험
function NextPart({ s }: { s: S }) {
  const qs = s.a!.savedQuestions;
  if (!qs.length) return null;
  return (
    <Stack gap={3}>
      <Txt variant="heading3B" accessibilityRole="header">다음에 해볼 것</Txt>
      {qs.map((q) => (
        <Surface key={q.id}>
          <LabeledText label={q.sourceActivityName ? `「${q.sourceActivityName}」에서` : '담은 질문'} values={[q.text]} />
          <TextButton label="관련 경험 보기" showChevron onPress={() => s.openRelated(q.id)} />
        </Surface>
      ))}
    </Stack>
  );
}

function Answers(props: { disabled: boolean; onYes: () => void; onEdit: () => void; onNo: () => void; onLater: () => void; noLabel?: string; noDisabled?: boolean }) {
  return (
    <Stack gap={2}>
      <ButtonRow secondary={{ label: '수정할게요', disabled: props.disabled, onPress: props.onEdit }} primary={{ label: '맞아요', disabled: props.disabled, onPress: props.onYes }} />
      <Stack row gap={5} justify="center">
        <TextButton label={props.noLabel ?? '아니에요'} disabled={props.disabled || props.noDisabled} onPress={props.onNo} />
        <TextButton label="아직 모르겠어요" disabled={props.disabled} onPress={props.onLater} />
      </Stack>
    </Stack>
  );
}

function EditBox({ s, withPublic }: { s: S; withPublic?: boolean }) {
  const e = s.editing!;
  return (
    <Stack gap={2}>
      <TextArea value={e.text} onChangeText={s.setEditText} maxLength={ANALYSIS_EDIT_MAX} accessibilityLabel="고칠 문장" placeholder={`${ANALYSIS_EDIT_MAX}자까지`} error={s.editError} />
      {withPublic ? <TextArea value={e.publicText ?? ''} onChangeText={s.setEditPublicText} maxLength={ANALYSIS_EDIT_MAX} label="공개용 문장" placeholder="공개용 문장" /> : null}
      <ButtonRow secondary={{ label: '취소', onPress: s.cancelEdit }} primary={{ label: '저장', disabled: s.busy, onPress: s.saveEdit }} />
    </Stack>
  );
}
