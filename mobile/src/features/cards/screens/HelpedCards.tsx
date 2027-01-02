// ARC-03 도움이 된 경험 — 내 경험 탭 ?section=helpful 의 내용. '도움이 됐어요'를 누른 남의 카드 (= 담은 경험, POL-36)
// 로직은 useHelpedCards. TODO(디자인): 시안이 오면 이 파일만
import { router, type Href } from 'expo-router';

import { errorText, repos } from '@/api';
import { ExperienceCard, GenreBadge, Result, TextButton, Txt } from '@/components';
import type { HelpedCard } from '@/models';

import { cardPeriodLabel } from '../format';
import { useHelpedCards } from '../hooks';

export function HelpedCards() {
  const q = useHelpedCards();
  // TODO(기획): 문구
  if (!repos.cardHelp.ready) return <Result title="준비 중이에요" description="도움이 됐던 경험을 여기에 모아 둘 수 있게 만들고 있어요" />;
  if (q.isPending) return <Txt color="secondary">불러오는 중…</Txt>;
  if (q.isError) return <Result type="error" title="도움이 된 경험을 못 불러왔어요" description={errorText(q.error)} action={{ label: '다시 시도', onPress: () => void q.refetch() }} />;
  const items = q.data.pages.flatMap((p) => p.items);
  if (!items.length)
    return <Result title="아직 도움이 된 경험이 없어요" description="경험 카드에서 ‘도움이 됐어요’를 누르면 여기에 모여요" action={{ label: '탐색하러 가기', onPress: () => router.push('/explore' as Href) }} />;
  return (
    <>
      {items.map((h) => (
        <HelpedRow key={h.card.id} h={h} />
      ))}
      {q.hasNextPage ? <TextButton label={q.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} disabled={q.isFetchingNextPage} onPress={() => void q.fetchNextPage()} /> : null}
    </>
  );
}

function HelpedRow({ h: { card, reason } }: { h: HelpedCard }) {
  const title = card.activityName ?? '(이름 가림)';
  return (
    <ExperienceCard
      title={title}
      accessibilityLabel={title}
      status={[cardPeriodLabel(card.period), card.role].filter(Boolean).join(' · ')}
      badges={card.genre ? <GenreBadge value={card.genre} /> : null}
      quote={card.oneLiner}
      metadata={reason ? `내가 남긴 이유 · ${reason.text ?? reason.chip}` : undefined}
      onPress={() => router.push({ pathname: '/card/[id]', params: { id: card.id } } as unknown as Href)}
    />
  );
}
