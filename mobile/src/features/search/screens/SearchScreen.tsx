// /search — 찾아보기 view (EXP-03 · 03a · 03b). 로직은 useSearchScreen — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { GENRES } from '@/constants/choices';
import { SEARCH_MAX_CHARS, SEARCH_MIN_CHARS } from '@/constants/limits';
import { RelatedCardBox } from '@/features/explore/parts';
import type { SearchActivity } from '@/models';
import { Box, Chip, ChipWrap, Field, Hint, LinkText, ScreenHeader, SubLabel, WIRE, WireButton } from '@/ui/wire';

import { experienceCountLabel, SEARCH_GROUPS } from '../search';
import { useSearchScreen } from '../useSearchScreen';

type S = ReturnType<typeof useSearchScreen>;

export function SearchScreen() {
  const s = useSearchScreen();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top']}>
      <ScreenHeader title="찾아보기" onBack={s.back} />
      <View style={{ paddingHorizontal: 16, gap: 6 }}>
        {/* EXP-03-② 검색창 */}
        <Field
          value={s.input}
          onChangeText={s.setInput}
          onSubmitEditing={s.submit}
          returnKeyType="search"
          maxLength={SEARCH_MAX_CHARS}
          placeholder="활동·역할·한 일로 찾아보기"
        />
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <LinkText title="검색" onPress={s.submit} disabled={s.tooShort || !s.input.trim()} />
          {s.searching ? <LinkText title="지우기" onPress={s.clear} /> : null}
        </View>
        {s.tooShort ? <Hint>{SEARCH_MIN_CHARS}글자부터 찾을 수 있어요</Hint> : null}
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {s.searching ? <Results s={s} /> : <Start s={s} />}
      </ScrollView>
    </SafeAreaView>
  );
}

// 검색 전 (EXP-03-③④⑤⑥)
function Start({ s }: { s: S }) {
  return (
    <>
      {s.recent.recent.length ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, fontWeight: '600', color: WIRE.ink }}>최근 검색</Text>
            <LinkText title="전체 삭제" onPress={s.recent.clear} />
          </View>
          <ChipWrap>
            {s.recent.recent.map((t) => (
              <Chip key={t} label={t} onPress={() => s.pickRecent(t)} />
            ))}
          </ChipWrap>
        </View>
      ) : null}
      {s.seeds.length ? (
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: '600', color: WIRE.ink }}>내 기록에서 찾아보기</Text>
          <ChipWrap>
            {s.seeds.map((t) => (
              <Chip key={t} label={t} onPress={() => s.pickSeed(t)} />
            ))}
          </ChipWrap>
        </View>
      ) : null}
      {s.savedQuestions.length ? (
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: '600', color: WIRE.ink }}>담은 질문으로 찾아보기</Text>
          {s.savedQuestions.slice(0, 3).map((q) => (
            <Box key={q.id} soft>
              <Text style={{ color: WIRE.ink }}>{q.text}</Text>
              <LinkText title="이 질문으로 찾기 ›" onPress={() => s.searchQuestion(q)} />
            </Box>
          ))}
        </View>
      ) : null}
      <View style={{ gap: 8 }}>
        <Text style={{ fontWeight: '600', color: WIRE.ink }}>장르로 둘러보기</Text>
        <ChipWrap>
          {GENRES.map((g) => (
            <Chip key={g} label={g} selected={s.genre === g} onPress={() => s.setGenre(g)} />
          ))}
        </ChipWrap>
        {s.genre ? (
          s.genreList.isPending ? (
            <Text style={{ color: WIRE.sub }}>불러오는 중…</Text>
          ) : s.genreList.isError ? (
            <Hint>못 불러왔어요 ({isAppError(s.genreList.error) ? s.genreList.error.code : String(s.genreList.error)})</Hint>
          ) : s.genreList.data?.length ? (
            s.genreList.data.map((a) => <ActivityRow key={a.id} a={a} s={s} />)
          ) : (
            <Hint>이 장르의 공식 활동이 아직 없어요</Hint>
          )
        ) : null}
      </View>
    </>
  );
}

// 검색 결과 (EXP-03a) · 없음 (EXP-03b)
function Results({ s }: { s: S }) {
  if (s.results.isPending) return <Text style={{ color: WIRE.sub }}>찾는 중…</Text>;
  if (s.results.isError)
    return (
      <Box>
        <Hint>검색하지 못했어요 ({isAppError(s.results.error) ? s.results.error.code : String(s.results.error)})</Hint>
        <WireButton title="다시 시도" kind="secondary" onPress={() => void s.results.refetch()} />
      </Box>
    );
  const r = s.merged!;
  if (s.empty)
    return (
      <Box soft>
        <Text style={{ color: WIRE.ink }}>‘{s.q}’와 맞는 경험이 아직 없어요. 줄임말이라면 정식 이름으로도 찾아보세요</Text>
        {r.suggestions.length ? (
          <>
            <SubLabel>혹시 이 활동인가요?</SubLabel>
            {r.suggestions.map((a) => (
              <ActivityRow key={a.id} a={a} s={s} />
            ))}
          </>
        ) : null}
      </Box>
    );
  const all = s.group === 'all';
  return (
    <>
      <ChipWrap>
        {SEARCH_GROUPS.map((g) => (
          <Chip key={g.key} label={g.label} selected={s.group === g.key} onPress={() => s.setGroup(g.key)} />
        ))}
      </ChipWrap>
      {r.activities?.items.length ? (
        <Group title="공식 활동" total={r.activities.total} more={all && r.activities.total > r.activities.items.length} onMore={() => s.setGroup('activities')}>
          {r.activities.items.map((a) => (
            <ActivityRow key={a.id} a={a} s={s} />
          ))}
        </Group>
      ) : null}
      {r.content?.items.length ? (
        <Group title="역할·한 일" total={r.content.total} more={all && r.content.total > r.content.items.length} onMore={() => s.setGroup('content')}>
          {r.content.items.map((c) => (
            <RelatedCardBox key={c.card.id} card={c.card} questionId={null} />
          ))}
        </Group>
      ) : null}
      {r.qa?.items.length ? (
        <Group title="Q&A" total={r.qa.total} more={all && r.qa.total > r.qa.items.length} onMore={() => s.setGroup('qa')}>
          {r.qa.items.map((x) => (
            <Box key={x.id}>
              <Text style={{ fontSize: 13, color: WIRE.sub }}>{x.activityName ?? '경험'}의 Q&A · 익명</Text>
              <Text style={{ color: WIRE.ink }}>Q. {x.question}</Text>
              {x.answer ? <Text style={{ color: WIRE.ink }}>A. {x.answer}</Text> : <Text style={{ color: WIRE.sub }}>아직 답이 없어요</Text>}
              <LinkText title="카드에서 보기 ›" onPress={() => s.openQa(x.experienceId, x.id)} />
            </Box>
          ))}
        </Group>
      ) : null}
      {!all && s.results.hasNextPage ? (
        <LinkText title={s.results.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void s.results.fetchNextPage()} />
      ) : null}
    </>
  );
}

function Group({ title, total, more, onMore, children }: { title: string; total: number; more: boolean; onMore: () => void; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontWeight: '700', color: WIRE.ink }}>
        {title} {total}
      </Text>
      {children}
      {more ? <LinkText title={`${title} 더보기 ›`} onPress={onMore} /> : null}
    </View>
  );
}

// 공식 활동 행 (EXP-03a-②): 활동명·분야·경험 수. 탭 → ACT-01 /activity/[id]
function ActivityRow({ a, s }: { a: Pick<SearchActivity, 'id' | 'name' | 'genre' | 'organizer' | 'experienceCount'>; s: S }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${a.name} 활동 페이지`} onPress={() => s.openActivity(a.id)}>
      <Box>
        <Text style={{ fontWeight: '600', color: WIRE.ink }}>{a.name} ›</Text>
        <Text style={{ fontSize: 13, color: WIRE.sub }}>{[a.genre, a.organizer, experienceCountLabel(a.experienceCount)].filter(Boolean).join(' · ')}</Text>
      </Box>
    </Pressable>
  );
}
