// stub 에 훅 응답을 글자로 그대로 (ROADMAP P2 "stub 화면에 응답 원본(JSON)을 그대로"). 디자인 없음
// 로딩·에러·빈 결과·다음 쪽까지 글자로만. 진짜 화면이 오면(P4) 이 컴포넌트는 안 쓴다
import type { InfiniteData, UseInfiniteQueryResult, UseQueryResult } from '@tanstack/react-query';
import { Button, Text, View } from 'react-native';

import { isAppError } from '@/api/AppError';
import { ERROR_MESSAGES } from '@/constants/errors';
import type { Page } from '@/models';

function ErrorText({ error }: { error: unknown }) {
  if (!isAppError(error)) return <Text>에러 (AppError 아님): {String(error)}</Text>;
  return (
    <>
      <Text>
        에러: {error.code}
        {error.status ? ` (HTTP ${error.status})` : ''} → 문구 &quot;{ERROR_MESSAGES[error.code]}&quot;
      </Text>
      {Object.keys(error.details).length ? <Text>details: {JSON.stringify(error.details)}</Text> : null}
    </>
  );
}

function Header({ title }: { title: string }) {
  return <Text style={{ fontWeight: 'bold' }}>{title}</Text>;
}

// 상태 글자: 부르지 않음 / 로딩 / 에러 / 다시 받는 중. 데이터가 있으면 null
function Status({ query }: { query: UseQueryResult<unknown> | UseInfiniteQueryResult<unknown> }) {
  if (query.isPending && query.fetchStatus === 'idle') return <Text>부르지 않음 (필요한 id 없음)</Text>;
  if (query.isPending) return <Text>로딩 중…</Text>;
  if (query.isError) {
    return (
      <>
        <ErrorText error={query.error} />
        <Button title="다시 시도" onPress={() => void query.refetch()} />
      </>
    );
  }
  return null;
}

type Props = { title: string; query: UseQueryResult<unknown> };

// 한 번에 받는 응답 (카드 상세·분석·공개 미리보기)
export function QueryDump({ title, query }: Props) {
  return (
    <View style={{ gap: 4 }}>
      <Header title={title} />
      <Status query={query} />
      {query.isSuccess ? (
        <>
          {query.isFetching ? <Text>다시 받는 중…</Text> : null}
          <Text selectable>{JSON.stringify(query.data, null, 2)}</Text>
        </>
      ) : null}
    </View>
  );
}

type PageProps<T> = { title: string; query: UseInfiniteQueryResult<InfiniteData<Page<T>>> };

// cursor 목록 (카드 목록·관련 경험). 받은 쪽을 이어 붙여 보여주고 "다음 쪽" 버튼
export function PageDump<T>({ title, query }: PageProps<T>) {
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <View style={{ gap: 4 }}>
      <Header title={title} />
      <Status query={query} />
      {query.isSuccess ? (
        <>
          <Text>
            {query.data.pages.length}쪽 · {items.length}개{items.length === 0 ? ' — 빈 결과' : ''}
          </Text>
          <Text selectable>{JSON.stringify(items, null, 2)}</Text>
          {query.isFetchingNextPage ? <Text>다음 쪽 불러오는 중…</Text> : null}
          {query.hasNextPage ? (
            <Button title="다음 쪽" onPress={() => void query.fetchNextPage()} />
          ) : (
            <Text>끝 (nextCursor 없음)</Text>
          )}
        </>
      ) : null}
    </View>
  );
}
