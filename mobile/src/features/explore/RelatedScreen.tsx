// /question/[id] — 관련 경험 더보기 (지은님 프로토타입 EXP-01d, 12/27 와이어프레임)
// 고른 질문(유형 태그와 함께) + 그 질문의 관련 경험 전부, 관련 높은 순, 아래로 더 불러옴. 없으면 EXP-01c
// 역할 필터는 12/17 삭제, 분야 필터 UI 는 디자인에서 (ROUTING 4.5 ?filter= 는 그대로 받음)
import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { useMyQuestion, useRelated } from '@/features/question/hooks';
import { isWriteMoreQuestion } from '@/navigation/redirects';
import { Box, Hint, LinkText, ScreenHeader, TypeTag, WIRE } from '@/ui/wire';

import { NoRelated, QUESTION_TYPE_LABEL, RelatedCardBox, RelatedLoadState } from './parts';

export function RelatedScreen() {
  const { id, filter } = useLocalSearchParams<{ id: string; filter?: string }>();
  const question = useMyQuestion(id);
  const q = question.data;
  // 더 적어보기 질문이면 답하기로 (ROUTING 4.5 — /related 가 400). mock 뼈대 id('wm-')도 그대로
  if ((id && isWriteMoreQuestion(id)) || q?.type === 'write_more') {
    return <Redirect href={{ pathname: '/question/[id]/answer', params: { id } } as Href} />;
  }
  const back = () => (router.canGoBack() ? router.back() : router.replace('/explore' as Href));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top']}>
      <ScreenHeader title={q ? `「${q.sourceActivityName}」 관련 경험` : '관련 경험'} onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {question.isPending ? <Text>불러오는 중…</Text> : null}
        {question.isError ? (
          <>
            <Hint>{isAppError(question.error) && question.error.code === 'NOT_FOUND' ? '볼 수 없는 질문이에요' : `질문을 못 불러왔어요 (${isAppError(question.error) ? question.error.code : ''})`}</Hint>
            {isAppError(question.error) && question.error.code === 'NOT_FOUND' ? null : <LinkText title="다시 시도" onPress={() => void question.refetch()} />}
          </>
        ) : null}
        {q ? (
          q.type === 'unknown' ? (
            <Hint>지금은 볼 수 없는 질문이에요</Hint>
          ) : (
            <RelatedList questionId={q.id} questionText={q.text} typeLabel={QUESTION_TYPE_LABEL[q.type]} filter={filter} question={q} />
          )
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function RelatedList({
  questionId,
  questionText,
  typeLabel,
  filter,
  question,
}: {
  questionId: string;
  questionText: string;
  typeLabel: string;
  filter?: string;
  question: NonNullable<ReturnType<typeof useMyQuestion>['data']>;
}) {
  const related = useRelated({ questionId, filter });
  const items = related.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <View style={{ gap: 16 }}>
      <Box>
        <TypeTag label={typeLabel} />
        <Text style={{ fontSize: 16, color: WIRE.ink }}>{questionText}</Text>
        <RelatedLoadState pending={related.isPending} error={related.isError ? related.error : null} onRetry={() => void related.refetch()} />
        {items.map((r) => (
          <RelatedCardBox key={r.card.id} card={r.card} questionId={questionId} />
        ))}
        {related.hasNextPage ? (
          <LinkText title={related.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void related.fetchNextPage()} />
        ) : null}
      </Box>
      {related.isSuccess && !items.length ? <NoRelated question={question} /> : null}
    </View>
  );
}
