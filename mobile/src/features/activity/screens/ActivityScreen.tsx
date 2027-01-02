// /activity/[id] — 활동 페이지 view (ACT-01 · 01a). 로직은 useActivityScreen — 디자인(P3)이 오면 이 파일만 갈아엎는다

import { ButtonRow, Chip, ChipGroup, GenreBadge, Header, Screen, ScreenScroll, Stack, Surface, TextButton, Txt } from '@/components';
import { RelatedCardBox } from '@/features/explore/parts';
import { experienceCountLabel } from '@/features/search/search';

import { useActivityScreen } from '../useActivityScreen';

type S = ReturnType<typeof useActivityScreen>;

export function ActivityScreen() {
  const s = useActivityScreen();
  const p = s.p;
  return (
    <Screen edges={['top']}>
      <Header title={p?.activity.name ?? '활동'} onBack={s.back} />
      <ScreenScroll gap={4}>
        {s.page.isPending ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {s.notFound ? <Txt variant="detailM" color="secondary">찾을 수 없는 활동이에요</Txt> : s.loadError ? (
          <Surface>
            <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{s.loadError}</Txt>
            <ButtonRow secondary={{ label: '다시 시도', onPress: () => void s.page.refetch() }} />
          </Surface>
        ) : null}
        {p ? (
          <>
            {/* ACT-01-① 공식 활동 정보. 01/02 결정: 주최 + 공식 페이지 링크만 (B-09). TODO(소윤): 응답에 URL 이 생기면 "공식 페이지 보기" (B-23). 참여 기관 직접 입력은 안 보임 */}
            <Surface>
              {p.activity.genre ? <GenreBadge value={p.activity.genre} /> : null}
              <Txt variant="heading3B">{p.activity.name}</Txt>
              <Txt color="secondary">{[p.activity.organizer && `주관 · ${p.activity.organizer}`, p.activity.type, experienceCountLabel(p.activity.experienceCount)].filter(Boolean).join(' · ')}</Txt>
            </Surface>
            {/* ACT-01-③ 활동 담기 / 해봤어요 */}
            <ButtonRow
              secondary={{ label: '해봤어요 · 기록하기', onPress: s.record }}
              primary={{ label: p.saved ? '활동 담음' : '활동 담기', disabled: s.save.isPending, onPress: s.toggleSave }}
            />
            {p.saved ? <Txt variant="detailM" color="secondary">내 경험의 ‘담은 활동’에 들어가요{p.notify ? ' · 새 경험이 생기면 알려드려요' : ''}</Txt> : null}
            {s.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{s.saveError}</Txt> : null}
            {p.few ? <FewPart s={s} /> : <FullPart s={s} />}
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}

function FullPart({ s }: { s: S }) {
  const p = s.p!;
  return (
    <>
      {/* ACT-01-② 경로: 서버에 아직 없음 */}
      <Surface tone="blue">
        <Txt variant="bodyB">이 활동을 한 사람들의 경로</Txt>
        <Txt color="secondary">기록이 충분히 모이면 열려요</Txt>
      </Surface>
      {/* ACT-01-④ 후기 2개 + 더보기. 순서는 서버가 준 그대로 — '내 경험과 비슷한 순'(POL-38)도 서버가 정렬 (팀_질문 R-10) */}
      <Stack gap={2}>
        <Txt variant="heading4B">후기 {p.reviews?.total ?? 0}</Txt>
        {s.reviews.map((c) => (
          <RelatedCardBox key={c.id} card={c} questionId={null} />
        ))}
        {s.more === 'reviews' ? (
          s.moreQuery.hasNextPage ? <TextButton label={s.moreQuery.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void s.moreQuery.fetchNextPage()} /> : null
        ) : (p.reviews?.total ?? 0) > s.reviews.length ? (
          <TextButton label="이 활동의 경험 더보기" showChevron onPress={() => s.showMore('reviews')} />
        ) : null}
      </Stack>
      {/* ACT-01-⑤ Q&A: 나도 궁금해요 많은 순 2개 */}
      <Stack gap={2}>
        <Txt variant="heading4B">Q&A {p.qa?.total ?? 0}</Txt>
        {s.qa.length === 0 ? <Txt variant="detailM" color="secondary">아직 이 활동에 남은 질문이 없어요</Txt> : null}
        {s.qa.map((q) => (
          <Surface key={q.id} gap={1}>
            <Txt variant="detailM" color="secondary">{q.askerNickname} · 나도 궁금해요 {q.curiousCount}</Txt>
            <Txt>Q. {q.question}</Txt>
            {q.answerHidden ? <Txt color="secondary">신고한 답변이에요</Txt> : q.answer ? <Txt>A. {q.answer}</Txt> : <Txt color="secondary">아직 답이 없어요</Txt>}
            <TextButton label="카드에서 보기" showChevron onPress={() => s.openQa(q.experienceId, q.id)} />
          </Surface>
        ))}
        {s.more === 'qa' ? (
          s.moreQuery.hasNextPage ? <TextButton label={s.moreQuery.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void s.moreQuery.fetchNextPage()} /> : null
        ) : (p.qa?.total ?? 0) > s.qa.length ? (
          <TextButton label="Q&A 전체" showChevron onPress={() => s.showMore('qa')} />
        ) : null}
      </Stack>
    </>
  );
}

// ACT-01a 경험 적음: 기준 숫자는 안 보임
function FewPart({ s }: { s: S }) {
  const p = s.p!;
  return (
    <>
      <Surface tone="blue">
        <Txt variant="bodyB">아직 이 활동의 경험이 적어요</Txt>
        {p.saved && p.notify ? (
          <Txt color="secondary">새 경험이 생기면 알려드릴게요</Txt>
        ) : (
          <>
            <Txt color="secondary">새 경험이 생기면 알려드릴까요?</Txt>
            <ButtonRow primary={{ label: '좋아요', disabled: s.save.isPending, onPress: s.notifyMe }} />
          </>
        )}
      </Surface>
      {p.similar.length ? (
        <Stack gap={2}>
          <Txt variant="detailB" color="secondary">비슷한 활동</Txt>
          <ChipGroup>
            {p.similar.map((a) => (
              <Chip key={a.id} label={a.name} onPress={() => s.openActivity(a.id)} />
            ))}
          </ChipGroup>
        </Stack>
      ) : null}
      <Surface>
        <Txt>이 활동을 해봤다면 첫 경험을 남겨주세요</Txt>
        <TextButton label="먼저 남기기" showChevron onPress={s.record} />
      </Surface>
    </>
  );
}
