// EXP-02a 내 카드 하단 "이 경험이 닿은 곳" — 작성자만. 개수 + 최근 이유 2개 → /reach?experienceId= (VAL-01a)
import { router, type Href } from 'expo-router';

import { repos } from '@/api';
import { Section, TextButton, Txt } from '@/components';
import { REACTION_HELPFUL } from '@/constants/choices';
import { REACH_PREVIEW_REASONS } from '@/constants/limits';

import { useReach } from '../useReach';

import { ReasonCard } from './ReachScreen';

// helpedFallback: 닿은 곳 서버가 없을 때 쓰는 수 (GET /cards/{id} helpful_reactions — 지금도 진짜 값)
export function CardReach({ experienceId, helpedFallback }: { experienceId: string; helpedFallback: number }) {
  const q = useReach(experienceId);
  const first = q.data?.pages[0];
  const ready = repos.cardHelp.ready;
  const reasons = first?.reasons.items.slice(0, REACH_PREVIEW_REASONS) ?? [];
  return (
    <Section title="이 경험이 닿은 곳" help="나에게만 보여요">
      <Txt>{REACTION_HELPFUL} {first?.helpedCount ?? helpedFallback}</Txt>
      {!ready ? <Txt variant="detailM" color="secondary">남겨진 이유 모아 보기는 준비 중이에요</Txt> : null}
      {q.isError ? <TextButton label="이유를 못 불러왔어요 · 다시 시도" onPress={() => void q.refetch()} /> : null}
      {reasons.map((r) => (
        <ReasonCard key={r.id} r={r} showName={false} />
      ))}
      {first ? <TextButton label="자세히 보기" accessibilityLabel="이 경험이 닿은 곳 자세히 보기" showChevron onPress={() => router.push({ pathname: '/reach', params: { experienceId } } as unknown as Href)} /> : null}
    </Section>
  );
}
