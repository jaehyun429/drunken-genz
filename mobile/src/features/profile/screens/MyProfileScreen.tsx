// /profile — 내 프로필 view (N5, PRF). 로직은 useMyProfileScreen. 시안은 나중에 — 부품·토큰으로 (P3 12/31)
import { Badge, ButtonRow, Header, InlineNotice, ListRow, Result, Screen, ScreenScroll, Section, Stack, Surface, Txt } from '@/components';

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
            <Section title="프로필로 공개한 경험">
              {!a.profileCards.length ? <Txt color="secondary">아직 없어요</Txt> : null}
              {a.profileCards.map((c) => (
                <ListRow key={c.id} title={c.name} accessibilityLabel={c.name} onPress={() => a.openCard(c.id)} />
              ))}
            </Section>
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
