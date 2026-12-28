// /activity/[id] — 활동 페이지 view (ACT-01 · 01a). 로직은 useActivityScreen — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RelatedCardBox } from '@/features/explore/parts';
import { experienceCountLabel } from '@/features/search/search';
import { Box, Chip, ChipWrap, Hint, LinkText, ScreenHeader, SubLabel, TypeTag, WIRE, WireButton } from '@/ui/wire';

import { useActivityScreen } from '../useActivityScreen';

type S = ReturnType<typeof useActivityScreen>;

export function ActivityScreen() {
  const s = useActivityScreen();
  const p = s.p;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top']}>
      <ScreenHeader title={p?.activity.name ?? '활동'} onBack={s.back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {s.page.isPending ? <Text style={{ color: WIRE.sub }}>불러오는 중…</Text> : null}
        {s.notFound ? <Hint>찾을 수 없는 활동이에요</Hint> : s.loadError ? (
          <Box>
            <Hint>{s.loadError}</Hint>
            <WireButton title="다시 시도" kind="secondary" onPress={() => void s.page.refetch()} />
          </Box>
        ) : null}
        {p ? (
          <>
            {/* ACT-01-① 공식 활동 정보. 비용·사전 지식은 서버에 없음 (B-09), 참여 기관 직접 입력은 안 보임 */}
            <Box>
              {p.activity.genre ? <TypeTag label={p.activity.genre} /> : null}
              <Text style={{ fontSize: 20, fontWeight: '700', color: WIRE.ink }}>{p.activity.name}</Text>
              <Text style={{ color: WIRE.sub }}>{[p.activity.organizer && `주관 · ${p.activity.organizer}`, p.activity.type, experienceCountLabel(p.activity.experienceCount)].filter(Boolean).join(' · ')}</Text>
            </Box>
            {/* ACT-01-③ 활동 담기 / 해봤어요 */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <WireButton title={s.save.isPending ? '…' : p.saved ? '★ 담음' : '☆ 활동 담기'} kind={p.saved ? 'secondary' : 'primary'} disabled={s.save.isPending} onPress={s.toggleSave} />
              </View>
              <View style={{ flex: 1 }}>
                <WireButton title="해봤어요 · 기록하기" kind="secondary" onPress={s.record} />
              </View>
            </View>
            {p.saved ? <Text style={{ fontSize: 13, color: WIRE.sub }}>보관소 ‘담은 활동’에 들어가요{p.notify ? ' · 새 경험이 생기면 알려드려요' : ''}</Text> : null}
            {s.saveError ? <Hint>{s.saveError}</Hint> : null}
            {p.few ? <FewPart s={s} /> : <FullPart s={s} />}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function FullPart({ s }: { s: S }) {
  const p = s.p!;
  return (
    <>
      {/* ACT-01-② 경로: 서버에 아직 없음 */}
      <Box soft>
        <Text style={{ fontWeight: '600', color: WIRE.ink }}>이 활동을 한 사람들의 경로</Text>
        <Text style={{ color: WIRE.sub }}>기록이 충분히 모이면 열려요</Text>
      </Box>
      {/* ACT-01-④ 후기: 관련 높은 순 2개 + 더보기 */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: WIRE.ink }}>후기 {p.reviews?.total ?? 0}</Text>
        {s.reviews.map((c) => (
          <RelatedCardBox key={c.id} card={c} questionId={null} />
        ))}
        {s.more === 'reviews' ? (
          s.moreQuery.hasNextPage ? <LinkText title={s.moreQuery.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void s.moreQuery.fetchNextPage()} /> : null
        ) : (p.reviews?.total ?? 0) > s.reviews.length ? (
          <LinkText title="이 활동의 경험 더보기 ›" onPress={() => s.showMore('reviews')} />
        ) : null}
      </View>
      {/* ACT-01-⑤ Q&A: 나도 궁금해요 많은 순 2개 */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: WIRE.ink }}>Q&A {p.qa?.total ?? 0}</Text>
        {s.qa.length === 0 ? <Hint>아직 이 활동에 남은 질문이 없어요</Hint> : null}
        {s.qa.map((q) => (
          <Box key={q.id}>
            <Text style={{ fontSize: 12, color: WIRE.sub }}>{q.askerNickname} · 나도 궁금해요 {q.curiousCount}</Text>
            <Text style={{ color: WIRE.ink }}>Q. {q.question}</Text>
            {q.answerHidden ? <Text style={{ color: WIRE.sub }}>신고한 답변이에요</Text> : q.answer ? <Text style={{ color: WIRE.ink }}>A. {q.answer}</Text> : <Text style={{ color: WIRE.sub }}>아직 답이 없어요</Text>}
            <LinkText title="카드에서 보기 ›" onPress={() => s.openQa(q.experienceId, q.id)} />
          </Box>
        ))}
        {s.more === 'qa' ? (
          s.moreQuery.hasNextPage ? <LinkText title={s.moreQuery.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void s.moreQuery.fetchNextPage()} /> : null
        ) : (p.qa?.total ?? 0) > s.qa.length ? (
          <LinkText title="Q&A 전체 ›" onPress={() => s.showMore('qa')} />
        ) : null}
      </View>
    </>
  );
}

// ACT-01a 경험 적음: 기준 숫자는 안 보임
function FewPart({ s }: { s: S }) {
  const p = s.p!;
  return (
    <>
      <Box soft>
        <Text style={{ fontWeight: '600', color: WIRE.ink }}>아직 이 활동의 경험이 적어요</Text>
        {p.saved && p.notify ? (
          <Text style={{ color: WIRE.sub }}>새 경험이 생기면 알려드릴게요</Text>
        ) : (
          <>
            <Text style={{ color: WIRE.sub }}>새 경험이 생기면 알려드릴까요?</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <WireButton title="좋아요" disabled={s.save.isPending} onPress={s.notifyMe} />
            </View>
          </>
        )}
      </Box>
      {p.similar.length ? (
        <View style={{ gap: 8 }}>
          <SubLabel>비슷한 활동</SubLabel>
          <ChipWrap>
            {p.similar.map((a) => (
              <Chip key={a.id} label={a.name} onPress={() => s.openActivity(a.id)} />
            ))}
          </ChipWrap>
        </View>
      ) : null}
      <Box>
        <Text style={{ color: WIRE.ink }}>이 활동을 해봤다면 첫 경험을 남겨주세요</Text>
        <LinkText title="먼저 남기기 ›" onPress={s.record} />
      </Box>
    </>
  );
}
