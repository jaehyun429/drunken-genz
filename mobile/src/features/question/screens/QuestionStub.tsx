// /question/[id] 뼈대. 더 적어보기 질문이면 답하기 화면으로 바꿔 보낸다 (ROUTING 4.5·6장)
import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

import { PageDump } from '@/navigation/QueryDump';
import { isWriteMoreQuestion } from '@/navigation/redirects';
import { ScreenStub } from '@/navigation/ScreenStub';

import { useRelated } from '../hooks';

export function QuestionStub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (id && isWriteMoreQuestion(id)) {
    return <Redirect href={{ pathname: '/question/[id]/answer', params: { id } } as Href} />;
  }
  return <ScreenStub id="question" extra={<RelatedDump id={id} />} />;
}

// 관련 경험 (POST /related). 리다이렉트할 때는 안 그려서 훅도 안 부름. q-empty 면 0개
function RelatedDump({ id }: { id: string | undefined }) {
  const { filter } = useLocalSearchParams<{ filter?: string }>();
  const related = useRelated({ questionId: id ?? '', filter });
  return <PageDump title="POST /related (mock)" query={related} />;
}
