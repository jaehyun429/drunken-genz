// /profile — 내 프로필 view (PRF-01). 로직은 useMyProfileScreen. 순서·글자는 피그마 1:357
// 남이 보는 화면과 같고, 자물쇠가 붙은 것(숨긴 칸·닿은 곳·내 분석·설정)은 나에게만 보인다
// 학교 메일 인증·인증된 활동 배지는 기능이 생길 때까지 안 보여줌 (01/02 하영)
import type { ReactNode } from 'react';

import { Header, Icon, InlineNotice, ListRow, Result, Screen, ScreenScroll, Section, Stack, Surface, TextButton, ToggleRow, Txt } from '@/components';

import { IDENTIFIABLE_NOTICE } from '../profileForm';
import { useMyProfileScreen } from '../useMyProfileScreen';

// 나에게만 보이는 줄
function OnlyMe({ children }: { children: ReactNode }) {
  return (
    <Stack row gap={2}>
      <Icon name="lock" />
      <Stack flex gap={1}>{children}</Stack>
    </Stack>
  );
}

export function MyProfileScreen() {
  const a = useMyProfileScreen();
  const shown = a.fields.filter((f) => f.state === 'public');
  const hidden = a.fields.filter((f) => f.state === 'private');
  const empty = a.fields.filter((f) => f.state === 'empty');
  return (
    <Screen edges={['top']}>
      <Header type="home" title="프로필" right={<TextButton label="편집" onPress={a.openEdit} />} />
      <ScreenScroll gap={5}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.loadError ? <Result type="error" title="프로필을 못 불러왔어요" description={a.loadError} action={{ label: '다시 시도', onPress: a.retry }} /> : null}
        {!a.loading && !a.loadError ? (
          <>
            <Stack gap={1}>
              <Txt variant="detailM" color="secondary">다른 사람에게 이렇게 보여요</Txt>
              <Stack row gap={1}>
                <Icon name="lock" />
                <Txt variant="detailM" color="secondary" flex>표시는 나에게만 보여요</Txt>
              </Stack>
            </Stack>
            <Surface gap={3}>
              <Txt variant="heading3B">{a.nickname}</Txt>
              {/* TODO(기획): 학교는 시안처럼 '서울 소재 대학'(넓게)으로 보일지 — 지금 값은 글자 입력이라 적은 그대로 (팀_질문 J-23) */}
              {shown.length ? <Txt>{shown.map((f) => f.value).join(' · ')}</Txt> : null}
              {a.bio.state === 'public' ? <Txt>{a.bio.value}</Txt> : null}
              {hidden.length ? (
                <OnlyMe>
                  <Txt color="secondary" accessibilityLabel={`나에게만 보임, ${hidden.map((f) => `${f.label} ${f.value}`).join(', ')}`}>{hidden.map((f) => f.value).join(' · ')}</Txt>
                </OnlyMe>
              ) : null}
              {a.bio.state === 'private' ? <OnlyMe><Txt color="secondary" accessibilityLabel={`나에게만 보임, ${a.bio.value}`}>{a.bio.value}</Txt></OnlyMe> : null}
              {empty.length ? <Txt variant="detailM" color="secondary">아직 안 적었어요: {empty.map((f) => f.label).join(', ')}</Txt> : null}
            </Surface>
            {!a.verified ? <InlineNotice icon="lock" text="학교 인증 전이라 프로필 공개는 아직 쓸 수 없어요. 기록은 익명으로 공개할 수 있어요" /> : null}
            {a.identifiable ? <InlineNotice tone="warning" text={IDENTIFIABLE_NOTICE} /> : null}
            <Section title={a.profileCards.length ? `공개한 경험 ${a.profileCards.length}` : '공개한 경험'} help="프로필 공개로 한 기록만 보여요">
              {a.cardsLoading ? <Txt color="secondary">불러오는 중…</Txt> : null}
              {a.cardsError ? <Result type="error" title="공개한 경험을 못 불러왔어요" description={a.cardsError} action={{ label: '다시 시도', onPress: a.retryCards }} /> : null}
              {/* PRF-01a. TODO(기획): 문구 */}
              {!a.cardsLoading && !a.cardsError && !a.profileCards.length ? <Txt color="secondary">아직 프로필로 공개한 경험이 없어요</Txt> : null}
              {a.profileCards.map((c) => (
                <ListRow key={c.id} title={c.name} accessibilityLabel={c.name} onPress={() => a.openCard(c.id)} />
              ))}
            </Section>
            {/* PRF-⑥ 나에게만. 수는 들어가서 봄 */}
            <ListRow icon="lock" title="내 경험이 닿은 곳" accessibilityLabel="내 경험이 닿은 곳" onPress={a.openReach} />
            <Section title="Q&A 기록">
              <ToggleRow label="프로필에 공개" sub="내가 받은 질문과 답변을 프로필에 보여줄지 정해요" value={a.qaShown} onChange={a.setQaShown} disabled={!a.canToggleQa} />
              {a.qaError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.qaError}</Txt> : null}
              {a.profileCards.length ? <QaList qa={a.qa} open={a.openQa} /> : null}
            </Section>
            <MyAnalysis analysis={a.analysis} />
            <Section title="설정" help="나에게만 보여요">
              {a.settings.map((s) => (
                <ListRow key={s.label} icon="lock" title={s.label} accessibilityLabel={s.label} onPress={s.open} />
              ))}
            </Section>
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}

type ScreenData = ReturnType<typeof useMyProfileScreen>;

// 프로필로 공개한 경험에 달린 것만 (확정표 26.1)
function QaList({ qa, open }: { qa: ScreenData['qa']; open: ScreenData['openQa'] }) {
  return (
    <>
      <TextButton label={qa.open ? '접기' : '받은 질문과 답변 보기'} onPress={qa.toggle} />
      {qa.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
      {qa.failed ? <TextButton label="일부를 못 불러왔어요 · 다시 시도" onPress={qa.retry} /> : null}
      {qa.open && !qa.loading && !qa.failed && !qa.rows.length ? <Txt color="secondary">아직 받은 질문이 없어요</Txt> : null}
      {qa.rows.map((q) => (
        <Surface key={q.id} gap={1} accessibilityLabel={`${q.activityName}, ${q.question}`} onPress={() => open(q.experienceId, q.id)}>
          <Txt variant="detailM" color="secondary">{q.activityName}</Txt>
          <Txt variant="bodyB">{q.question}</Txt>
          <Txt color="secondary">{q.answer ?? '아직 답변하지 않았어요'}</Txt>
        </Surface>
      ))}
    </>
  );
}

// 내 분석 (확정표 26.1): 기록 3개 미만이면 잠김 → 누르면 기록하기
function MyAnalysis({ analysis }: { analysis: ScreenData['analysis'] }) {
  const { state, open, record, retry } = analysis;
  return (
    <Section title="내 분석" help="나에게만 보여요">
      {state.kind === 'loading' ? <Txt color="secondary">불러오는 중…</Txt> : null}
      {state.kind === 'error' ? <TextButton label="분석을 못 불러왔어요 · 다시 시도" onPress={() => void retry()} /> : null}
      {state.kind === 'locked' ? <ListRow icon="lock" title={`${state.need}개 더 기록하면 열려요`} accessibilityLabel={`내 분석 잠김, ${state.need}개 더 기록하면 열려요. 기록하기`} onPress={record} /> : null}
      {state.kind === 'ready' ? <ListRow icon="lock" title={state.line ?? '분석 보러 가기'} detail={state.reaskCount ? `다시 확인할 패턴이 ${state.reaskCount}개 있어요` : undefined} accessibilityLabel="내 분석 보러 가기" onPress={open} /> : null}
    </Section>
  );
}
