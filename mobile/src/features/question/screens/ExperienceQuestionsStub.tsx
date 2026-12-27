// /experience/[id]/questions — 이 경험의 질문 (P2-T6). 디자인 없음, 상태 글자·버튼·질문 목록만
// 💰 "다시 시도"·"질문 만들기"·"질문 다시 만들기"는 Claude 를 부름. real 세션에서 누르는 건 하영 OK 뒤에만
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Button, Text, View } from 'react-native';

import { isAppError } from '@/api';
import { QUESTION_SCENARIOS, setMockQuestionScenario, type QuestionScenario } from '@/api/mock/questions';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import { ERROR_MESSAGES } from '@/constants/errors';
import { QUESTION_REGEN_PER_WINDOW, QUESTION_REGEN_WINDOW_HOURS } from '@/constants/limits';
import type { MyQuestion, QuestionType } from '@/models';
import { confirm } from '@/navigation/confirm';
import { ScreenStub } from '@/navigation/ScreenStub';

import { useExperienceQuestions, useRegenerate, useRetryQuestions } from '../hooks';
import { QUESTION_NO_NEW_TEXT, QUESTION_STATE_TEXT } from '../state';

const TYPE_LABEL: Record<QuestionType, string> = { write_more: '더 적어보기', try_next: '해볼 것', imagine: '상상해보기' };
const TYPE_ORDER: QuestionType[] = ['write_more', 'try_next', 'imagine'];

// TODO(기획): 확인 창 문구 임시 (12/27 하영). 서버는 새 생성이 끝나면 담지 않고 답 안 한 질문을 지움
const REGEN_LIMIT_TEXT = `${QUESTION_REGEN_WINDOW_HOURS}시간에 ${QUESTION_REGEN_PER_WINDOW}번`;

function MockQuestionButtons({ experienceId }: { experienceId: string }) {
  const { mode } = useSession();
  const qc = useQueryClient();
  if (mode !== 'fake') return null;
  const set = (s: QuestionScenario) => {
    setMockQuestionScenario(s);
    void qc.resetQueries({ queryKey: queryKeys.myQuestions.all });
  };
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: 'bold' }}>mock 질문 상태 (가짜 세션에서만, {experienceId})</Text>
      {QUESTION_SCENARIOS.map((s) => (
        <Button key={s} title={`mock: ${s}`} onPress={() => set(s)} />
      ))}
    </View>
  );
}

function errorText(e: unknown): string {
  if (!isAppError(e)) return String(e);
  if (e.code === 'QUESTION_REGEN_LIMIT') {
    const limit = typeof e.details.limit === 'number' ? e.details.limit : QUESTION_REGEN_PER_WINDOW;
    const hours = typeof e.details.window_hours === 'number' ? e.details.window_hours : QUESTION_REGEN_WINDOW_HOURS;
    return `질문은 ${hours}시간에 ${limit}번 만들 수 있어요 (QUESTION_REGEN_LIMIT)`;
  }
  return `${ERROR_MESSAGES[e.code]} (${e.code})`;
}

function QuestionLine({ q }: { q: MyQuestion }) {
  return (
    <View style={{ gap: 2, paddingLeft: 8 }}>
      <Text>
        · {q.text}
        {q.saved ? ' [담음]' : ''}
      </Text>
      <Text style={{ color: 'gray' }}>  출처: {q.source}</Text>
      {q.answer ? <Text style={{ color: 'gray' }}>  내 답: {q.answer}</Text> : null}
    </View>
  );
}

function Questions({ questions }: { questions: MyQuestion[] }) {
  return (
    <View style={{ gap: 8 }}>
      {TYPE_ORDER.map((t) => {
        const list = questions.filter((q) => q.type === t); // 모르는 type('unknown')은 숨김 (API 명세 1.3)
        if (!list.length) return null;
        return (
          <View key={t} style={{ gap: 4 }}>
            <Text style={{ fontWeight: 'bold' }}>
              {TYPE_LABEL[t]} ({list.length})
            </Text>
            {list.map((q) => (
              <QuestionLine key={q.id} q={q} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

function Body({ experienceId }: { experienceId: string }) {
  const { mode } = useSession();
  const { query, state, restartPolling } = useExperienceQuestions(experienceId);
  const regenerate = useRegenerate();
  const retry = useRetryQuestions();
  const busy = regenerate.isPending || retry.isPending;
  const cost = mode === 'real' ? ' (💰 Claude 호출)' : '';

  const runRegenerate = async (withLoss: boolean) => {
    if (busy) return;
    const ok = await confirm({
      title: withLoss ? '질문을 다시 만들까요?' : '질문을 만들까요?',
      message: withLoss ? `지금 질문 중 담지 않은 건 사라져요 · ${REGEN_LIMIT_TEXT}` : `${REGEN_LIMIT_TEXT} 만들 수 있어요`,
      ok: '만들기',
      cancel: '취소',
    });
    if (!ok) return;
    retry.reset();
    regenerate.mutate(experienceId, { onSuccess: restartPolling });
  };
  const runRetry = () => {
    if (busy) return;
    regenerate.reset();
    retry.mutate(experienceId, { onSuccess: restartPolling });
  };
  // retry 가 404 = 서버에 생성 기록이 없음 → "질문 만들기"로 (12/27 재현: batch 없으면 404)
  const retryNotFound = isAppError(retry.error) && retry.error.code === 'NOT_FOUND';

  if (query.isPending) return <Text>불러오는 중…</Text>;
  if (query.isError) {
    return (
      <View style={{ gap: 4 }}>
        <Text>에러: {errorText(query.error)}</Text>
        <Button title="다시 불러오기" onPress={() => void query.refetch()} />
      </View>
    );
  }
  const data = query.data;
  if (!state) return null;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontWeight: 'bold' }}>상태: {state.kind}</Text>
        {QUESTION_STATE_TEXT[state.kind] ? <Text>{QUESTION_STATE_TEXT[state.kind]}</Text> : null}
        {state.noNew ? <Text>{QUESTION_NO_NEW_TEXT}</Text> : null}
        <Text style={{ color: 'gray' }}>
          batch: {data.batch ? `${data.batch.generation}번째 · ${data.batch.status}${data.batch.failureReason ? ` (${data.batch.failureReason})` : ''}` : '없음'} · 저장{' '}
          {data.experienceCreatedAt} · {query.isFetching ? '읽는 중' : state.poll ? '3초마다 다시 읽음' : '다시 읽기 멈춤'}
        </Text>
      </View>

      {state.canRetry && !retryNotFound ? <Button title={`다시 시도${cost}`} disabled={busy} onPress={runRetry} /> : null}
      {retryNotFound || (state.canRegenerate && state.kind === 'expired') ? (
        <Button title={`질문 만들기${cost}`} disabled={busy} onPress={() => void runRegenerate(false)} />
      ) : null}
      {state.canRegenerate && state.kind === 'done' ? (
        <Button title={`질문 다시 만들기${cost}`} disabled={busy} onPress={() => void runRegenerate(true)} />
      ) : null}
      {busy ? <Text>보내는 중…</Text> : null}
      {regenerate.isSuccess && regenerate.data.note ? <Text>{regenerate.data.note}</Text> : null}
      {regenerate.isError ? <Text>다시 만들기 실패: {errorText(regenerate.error)}</Text> : null}
      {retry.isError ? <Text>다시 시도 실패: {retryNotFound ? '생성 기록이 없어요 — 질문 만들기로' : errorText(retry.error)}</Text> : null}

      <Questions questions={data.questions} />
      {data.questions.length === 0 ? <Text style={{ color: 'gray' }}>(질문 0개)</Text> : null}
    </View>
  );
}

export function ExperienceQuestionsStub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <ScreenStub
      id="experienceQuestions"
      extra={
        id ? (
          <View style={{ gap: 16 }}>
            <MockQuestionButtons experienceId={id} />
            <Body experienceId={id} />
          </View>
        ) : null
      }
    />
  );
}
