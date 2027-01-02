// /reach — 내 경험이 닿은 곳 view (VAL-01 · 카드 하나면 VAL-01a). 로직은 useReachScreen. 나에게만 보임
// TODO(디자인): VAL-01a 시안이 오면 이 파일만. 담긴 횟수는 도움이 됐어요와 합쳐져 없음, 이유 숨기기도 없음
import { useState } from 'react';

import { Header, Result, Screen, ScreenScroll, Section, Skeleton, Stack, Surface, TextButton, Txt, Unavailable } from '@/components';
import { qaDate } from '@/features/qa/format';
import type { ReachReason } from '@/models';

import { useReachScreen } from '../useReach';

export function ReachScreen() {
  const a = useReachScreen();
  if (a.notMine) return <Unavailable onBack={a.back} />;
  return (
    <Screen>
      <Header title={a.single ? '이 경험이 닿은 곳' : '내 경험이 닿은 곳'} onBack={a.back} />
      <ScreenScroll gap={5}>
        {/* TODO(기획): 문구 */}
        {!a.ready ? <Result title="준비 중이에요" description="공개한 경험이 누구에게 어떻게 도움이 됐는지 여기에 모아 보여드릴게요" /> : null}
        {a.loading ? <Skeleton /> : null}
        {a.error ? <Result type="error" title="닿은 곳을 못 불러왔어요" description={a.error} action={{ label: '다시 시도', onPress: a.retry }} /> : null}
        {a.ready && !a.loading && !a.error ? (
          <>
            <Txt color="secondary">{a.single ? '이 경험이 다른 사람에게 어떻게 쓰였는지 모았어요' : '공개한 경험이 다른 사람에게 어떻게 쓰였는지 모았어요'}</Txt>
            <Stack row gap={3}>
              <Count label="도움이 됐어요" n={a.helpedCount} />
              <Count label="받은 질문" n={a.questionCount} />
            </Stack>
            {a.frequent.length ? (
              <Section title="자주 언급된 점">
                {a.frequent.map((f) => (
                  <Txt key={f}>· {f}</Txt>
                ))}
              </Section>
            ) : null}
            <Section title="도움이 된 이유" help="누가 남겼는지는 보이지 않아요">
              {!a.reasons.length ? <Txt color="secondary">아직 남겨진 이유가 없어요</Txt> : null}
              {a.reasons.map((r) => (
                <ReasonCard key={r.id} r={r} showName={!a.single} />
              ))}
              {a.more ? <TextButton label={a.more.label} disabled={a.more.busy} onPress={a.more.onPress} /> : null}
            </Section>
            {a.single ? <TextButton label="내 경험 전체 보기" showChevron onPress={a.openAll} /> : null}
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}

function Count({ label, n }: { label: string; n: number }) {
  return (
    <Stack flex>
      <Surface gap={1} accessibilityLabel={`${label} ${n}`}>
        <Txt variant="heading3B">{n}</Txt>
        <Txt variant="detailM" color="secondary">{label}</Txt>
      </Surface>
    </Stack>
  );
}

// 이유 한 줄 — 카드 하단(EXP-02a)과 같이 씀
export function ReasonCard({ r, showName }: { r: ReachReason; showName: boolean }) {
  const [now] = useState(() => Date.now()); // 화면을 연 때 기준
  return (
    <Surface gap={1}>
      <Txt>{r.text ?? r.chip}</Txt>
      <Txt variant="detailM" color="secondary">{[showName ? r.activityName : null, qaDate(r.createdAt, now)].filter(Boolean).join(' · ')}</Txt>
    </Surface>
  );
}
