// /question/[id] — 관련 경험 더보기 (지은님 프로토타입 EXP-01d, 12/27 와이어프레임)
// 고른 질문(유형 태그와 함께) + 그 질문의 관련 경험 전부, 관련 높은 순, 아래로 더 불러옴. 없으면 EXP-01c
// 역할 필터는 12/17 삭제, 분야 필터 UI 는 디자인에서 (ROUTING 4.5 ?filter= 는 그대로 받음)
import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';

import { Header, QuestionCard, Screen, ScreenScroll, Stack, TextButton, Txt } from '@/components';
import { errorText, isAppError } from '@/api';
import { useMyQuestion, useRelated } from '@/features/question/hooks';
import { useReportMenu } from '@/features/qa/screens/ReportMenu';
import { isWriteMoreQuestion } from '@/navigation/redirects';

import { NoRelated, RelatedCardBox, RelatedLoadState } from './parts';

export function RelatedScreen() {
  const { id, filter } = useLocalSearchParams<{ id: string; filter?: string }>();
  const question = useMyQuestion(id);
  const q = question.data;
  const report = useReportMenu(q ? [{ label: '이 질문 신고하기', targetType: 'ai_question', targetId: q.id }] : []);
  // 더 적어보기 질문이면 답하기로 (ROUTING 4.5 — /related 가 400). mock 뼈대 id('wm-')도 그대로
  if ((id && isWriteMoreQuestion(id)) || q?.type === 'write_more') {
    return <Redirect href={{ pathname: '/question/[id]/answer', params: { id } } as Href} />;
  }
  const back = () => (router.canGoBack() ? router.back() : router.replace('/explore' as Href));
  return (
    <Screen edges={['top']}>
      <Header title={q ? `「${q.sourceActivityName}」 관련 경험` : '관련 경험'} onBack={back} action={report.action} />
      <ScreenScroll gap={4}>
        {question.isPending ? <Txt>불러오는 중…</Txt> : null}
        {question.isError ? (
          <>
            <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{isAppError(question.error) && question.error.code === 'NOT_FOUND' ? '볼 수 없는 질문이에요' : `질문을 못 불러왔어요 (${errorText(question.error)})`}</Txt>
            {isAppError(question.error) && question.error.code === 'NOT_FOUND' ? null : <TextButton label="다시 시도" onPress={() => void question.refetch()} />}
          </>
        ) : null}
        {q ? (
          q.type === 'unknown' ? (
            <Txt variant="detailM" color="secondary">지금은 볼 수 없는 질문이에요</Txt>
          ) : (
            <RelatedList questionId={q.id} questionText={q.text} filter={filter} question={q} />
          )
        ) : null}
      </ScreenScroll>
      {report.sheet}
    </Screen>
  );
}

function RelatedList({
  questionId,
  questionText,
  filter,
  question,
}: {
  questionId: string;
  questionText: string;
  filter?: string;
  question: NonNullable<ReturnType<typeof useMyQuestion>['data']>;
}) {
  const related = useRelated({ questionId, filter });
  const items = related.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <Stack gap={4}>
      <QuestionCard type={question.type === 'imagine' ? 'imagine' : 'try_next'} text={questionText} />
      <Stack gap={2}>
        <RelatedLoadState pending={related.isPending} error={related.isError ? related.error : null} onRetry={() => void related.refetch()} />
        {items.map((r) => (
          <RelatedCardBox key={r.card.id} card={r.card} questionId={questionId} />
        ))}
        {related.hasNextPage ? (
          <TextButton label={related.isFetchingNextPage ? '불러오는 중…' : '더 불러오기'} onPress={() => void related.fetchNextPage()} />
        ) : null}
      </Stack>
      {related.isSuccess && !items.length ? <NoRelated question={question} /> : null}
    </Stack>
  );
}
