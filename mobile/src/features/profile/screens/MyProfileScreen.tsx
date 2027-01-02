// /profile — 내 프로필 view (N5, PRF). 로직은 useMyProfileScreen. 시안은 나중에 — 부품·토큰으로 (P3 12/31)
import { Badge, ButtonRow, Header, InlineNotice, ListRow, Result, Screen, ScreenScroll, Section, Stack, Surface, TextButton, Txt } from '@/components';

import { useMyProfileScreen } from '../useMyProfileScreen';

const STATE_LABEL = { public: '공개', private: '나만', empty: '' } as const;

export function MyProfileScreen() {
  const a = useMyProfileScreen();
  return (
    <Screen edges={['top']}>
      <Header type="home" title="프로필" action={{ icon: 'gear', accessibilityLabel: '설정', onPress: a.openSettings }} />
      <ScreenScroll gap={5}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.loadError ? <Result type="error" title="프로필을 못 불러왔어요" description={a.loadError} action={{ label: '다시 시도', onPress: a.retry }} /> : null}
        {!a.loading && !a.loadError ? (
          <>
            <Surface gap={4}>
              <Txt variant="heading3B">{a.nickname}</Txt>
              {a.fields.map((f) => (
                <Stack key={f.label} row gap={2} align="center">
                  <Stack flex gap={1}>
                    <Txt variant="detailB" color="secondary">{f.label}</Txt>
                    <Txt color={f.value ? 'primary' : 'secondary'}>{f.value ?? '미입력'}</Txt>
                  </Stack>
                  {STATE_LABEL[f.state] ? <Badge label={STATE_LABEL[f.state]} type="weak" color={f.state === 'public' ? 'purple' : 'neutral'} size="small" /> : null}
                </Stack>
              ))}
              <Txt variant="detailM" color="secondary">받은 질문·답변 {a.qaShown ? '공개' : '나만'}</Txt>
              <ButtonRow secondary={{ label: '프로필 편집', onPress: a.openEdit }} />
            </Surface>
            {!a.verified ? <InlineNotice icon="lock" text="학교 인증 전이라 프로필 공개는 아직 쓸 수 없어요. 기록은 익명으로 공개할 수 있어요" /> : null}
            {a.identifiable ? <InlineNotice text="학교·전공·학년을 다 보여주면 누군지 특정될 수 있어요" /> : null}
            <MyAnalysis analysis={a.analysis} />
            <Section title="공개한 경험" help="프로필 공개로 한 기록만 보여요">
              {a.cardsLoading ? <Txt color="secondary">불러오는 중…</Txt> : null}
              {a.cardsError ? <Result type="error" title="공개한 경험을 못 불러왔어요" description={a.cardsError} action={{ label: '다시 시도', onPress: a.retryCards }} /> : null}
              {/* PRF-01a. TODO(기획): 문구 */}
              {!a.cardsLoading && !a.cardsError && !a.profileCards.length ? <Txt color="secondary">아직 프로필로 공개한 경험이 없어요</Txt> : null}
              {a.profileCards.map((c) => (
                <ListRow key={c.id} title={c.name} accessibilityLabel={c.name} onPress={() => a.openCard(c.id)} />
              ))}
            </Section>
            {a.profileCards.length ? (
              <Section title="질문과 답변" help="프로필로 공개한 경험에 달린 것만 보여요">
                <TextButton label={a.qa.open ? '접기' : '펼쳐 보기'} onPress={a.qa.toggle} />
                {a.qa.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
                {a.qa.failed ? <TextButton label="일부를 못 불러왔어요 · 다시 시도" onPress={a.qa.retry} /> : null}
                {a.qa.open && !a.qa.loading && !a.qa.failed && !a.qa.rows.length ? <Txt color="secondary">아직 받은 질문이 없어요</Txt> : null}
                {a.qa.rows.map((q) => (
                  <Surface key={q.id} gap={1} accessibilityLabel={`${q.activityName}, ${q.question}`} onPress={() => a.openQa(q.experienceId, q.id)}>
                    <Txt variant="detailM" color="secondary">{q.activityName}</Txt>
                    <Txt variant="bodyB">{q.question}</Txt>
                    <Txt color="secondary">{q.answer ?? '아직 답변하지 않았어요'}</Txt>
                  </Surface>
                ))}
              </Section>
            ) : null}
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}

// 내 분석 (확정표 26.1): 기록 3개 미만이면 잠김 → 누르면 기록하기
function MyAnalysis({ analysis }: { analysis: ReturnType<typeof useMyProfileScreen>['analysis'] }) {
  const { state, open, record, retry } = analysis;
  return (
    <Section title="내 분석">
      {state.kind === 'loading' ? <Txt color="secondary">불러오는 중…</Txt> : null}
      {state.kind === 'error' ? <TextButton label="분석을 못 불러왔어요 · 다시 시도" onPress={() => void retry()} /> : null}
      {state.kind === 'locked' ? <ListRow icon="lock" title={`${state.need}개 더 기록하면 열려요`} accessibilityLabel={`내 분석 잠김, ${state.need}개 더 기록하면 열려요. 기록하기`} onPress={record} /> : null}
      {state.kind === 'ready' ? <ListRow title={state.line ?? '분석 보러 가기'} detail={state.reaskCount ? `다시 확인할 패턴이 ${state.reaskCount}개 있어요` : undefined} accessibilityLabel="내 분석 보러 가기" onPress={open} /> : null}
    </Section>
  );
}
