// /search — 찾아보기 view (EXP-03 · 03a · 03b). 로직은 useSearchScreen — 디자인(P3)이 오면 이 파일만 갈아엎는다

import { ButtonRow, Chip, ChipGroup, Gutter, Header, ListRow, Screen, ScreenScroll, SearchField, Stack, Surface, TextButton, Txt } from '@/components';
import { isAppError } from '@/api';
import { GENRES } from '@/constants/choices';
import { SEARCH_MAX_CHARS, SEARCH_MIN_CHARS } from '@/constants/limits';
import { RelatedCardBox } from '@/features/explore/parts';
import type { SearchActivity } from '@/models';

import { experienceCountLabel, SEARCH_GROUPS } from '../search';
import { useSearchScreen } from '../useSearchScreen';

type S = ReturnType<typeof useSearchScreen>;

export function SearchScreen() {
  const s = useSearchScreen();
  return (
    <Screen edges={['top']}>
      <Header title="찾아보기" onBack={s.back} />
      <Gutter>
        {/* EXP-03-② 검색창 */}
        <SearchField accessibilityLabel="찾아보기" value={s.input} onChangeText={s.setInput} onSubmitEditing={s.submit} returnKeyType="search" maxLength={SEARCH_MAX_CHARS} placeholder="활동·역할·한 일로 찾아보기" />
        <Stack row gap={4}>
          <TextButton label="검색" onPress={s.submit} disabled={s.tooShort || !s.input.trim()} />
          {s.searching ? <TextButton label="검색 지우기" onPress={s.clear} /> : null}
        </Stack>
        {s.tooShort ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{SEARCH_MIN_CHARS}글자부터 찾을 수 있어요</Txt> : null}
      </Gutter>
      <ScreenScroll gap={6}>
        {s.searching ? <Results s={s} /> : <Start s={s} />}
      </ScreenScroll>
    </Screen>
  );
}

// 검색 전 (EXP-03-③④⑤⑥)
function Start({ s }: { s: S }) {
  return (
    <>
      {s.recent.recent.length ? (
        <Stack gap={2}>
          <Stack row>
            <Txt variant="heading4B" flex>최근 검색</Txt>
            <TextButton label="전체 삭제" onPress={s.recent.clear} />
          </Stack>
          <ChipGroup>
            {s.recent.recent.map((t) => (
              <Chip key={t} label={t} onPress={() => s.pickRecent(t)} />
            ))}
          </ChipGroup>
        </Stack>
      ) : null}
      {s.seeds.length ? (
        <Stack gap={2}>
          <Txt variant="heading4B">내 기록에서 찾아보기</Txt>
          <ChipGroup>
            {s.seeds.map((t) => (
              <Chip key={t} label={t} onPress={() => s.pickSeed(t)} />
            ))}
          </ChipGroup>
        </Stack>
      ) : null}
      {s.savedQuestions.length ? (
        <Stack gap={2}>
          <Txt variant="heading4B">담은 질문으로 찾아보기</Txt>
          {s.savedQuestions.slice(0, 3).map((q) => (
            <Surface tone="blue" key={q.id}>
              <Txt>{q.text}</Txt>
              <TextButton label="이 질문으로 찾기" showChevron onPress={() => s.searchQuestion(q)} />
            </Surface>
          ))}
        </Stack>
      ) : null}
      <Stack gap={2}>
        <Txt variant="heading4B">장르로 둘러보기</Txt>
        <ChipGroup>
          {GENRES.map((g) => (
            <Chip key={g} label={g} selected={s.genre === g} onPress={() => s.setGenre(g)} />
          ))}
        </ChipGroup>
        {s.genre ? (
          s.genreList.isPending ? (
            <Txt color="secondary">불러오는 중…</Txt>
          ) : s.genreList.isError ? (
            <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">못 불러왔어요 ({isAppError(s.genreList.error) ? s.genreList.error.code : String(s.genreList.error)})</Txt>
          ) : s.genreList.data?.length ? (
            s.genreList.data.map((a) => <ActivityRow key={a.id} a={a} s={s} />)
          ) : (
            <Txt variant="detailM" color="secondary">이 장르의 공식 활동이 아직 없어요</Txt>
          )
        ) : null}
      </Stack>
    </>
  );
}

// 검색 결과 (EXP-03a) · 없음 (EXP-03b)
function Results({ s }: { s: S }) {
  if (s.results.isPending) return <Txt color="secondary">찾는 중…</Txt>;
  if (s.results.isError)
    return (
      <Surface>
        <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">검색하지 못했어요 ({isAppError(s.results.error) ? s.results.error.code : String(s.results.error)})</Txt>
        <ButtonRow secondary={{ label: '다시 시도', onPress: () => void s.results.refetch() }} />
      </Surface>
    );
  const r = s.merged!;
  if (s.empty)
    return (
      <Surface tone="blue">
        <Txt>‘{s.q}’와 맞는 경험이 아직 없어요. 줄임말이라면 정식 이름으로도 찾아보세요</Txt>
        {r.suggestions.length ? (
          <>
            <Txt variant="detailB" color="secondary">혹시 이 활동인가요?</Txt>
            {r.suggestions.map((a) => (
              <ActivityRow key={a.id} a={a} s={s} />
            ))}
          </>
        ) : null}
      </Surface>
    );
  const all = s.group === 'all';
  return (
    <>
      <ChipGroup>
        {SEARCH_GROUPS.map((g) => (
          <Chip key={g.key} label={g.label} selected={s.group === g.key} onPress={() => s.setGroup(g.key)} />
        ))}
      </ChipGroup>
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
            <Surface key={x.id} gap={1}>
              <Txt variant="detailM" color="secondary">{x.activityName ?? '경험'}의 Q&A · 익명</Txt>
              <Txt>Q. {x.question}</Txt>
              {x.answer ? <Txt>A. {x.answer}</Txt> : <Txt color="secondary">아직 답이 없어요</Txt>}
              <TextButton label="카드에서 보기" showChevron onPress={() => s.openQa(x.experienceId, x.id)} />
            </Surface>
          ))}
        </Group>
      ) : null}
      {!all && s.results.hasNextPage ? (
        <TextButton label={s.results.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void s.results.fetchNextPage()} />
      ) : null}
    </>
  );
}

function Group({ title, total, more, onMore, children }: { title: string; total: number; more: boolean; onMore: () => void; children: React.ReactNode }) {
  return (
    <Stack gap={2}>
      <Txt variant="heading4B">
        {title} {total}
      </Txt>
      {children}
      {more ? <TextButton label={`${title} 더보기`} showChevron onPress={onMore} /> : null}
    </Stack>
  );
}

// 공식 활동 행 (EXP-03a-②): 활동명·분야·경험 수. 탭 → ACT-01 /activity/[id]
function ActivityRow({ a, s }: { a: Pick<SearchActivity, 'id' | 'name' | 'genre' | 'organizer' | 'experienceCount'>; s: S }) {
  return (
    <ListRow
      title={a.name}
      accessibilityLabel={`${a.name} 활동 페이지`}
      detail={[a.genre, a.organizer, experienceCountLabel(a.experienceCount)].filter(Boolean).join(' · ')}
      onPress={() => s.openActivity(a.id)}
    />
  );
}
