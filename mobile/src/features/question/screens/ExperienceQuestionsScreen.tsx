// /experience/[id]/questions — 이 경험의 질문 (P2-T6). 시안 없음 — 부품·토큰으로만 (P3 12/31)
// 💰 "다시 시도"·"질문 만들기"·"질문 다시 만들기"는 Claude 를 부름. real 세션에서 누르는 건 하영 OK 뒤에만
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams, type Href } from 'expo-router';

import { isAppError } from '@/api';
import { ButtonRow, Header, InlineNotice, ListRow, QuestionCard, Result, Screen, ScreenScroll, Section, Skeleton, Stack, TextButton, Txt } from '@/components';
import { QUESTION_SCENARIOS, setMockQuestionScenario, type QuestionScenario } from '@/api/mock/questions';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import { ERROR_MESSAGES } from '@/constants/errors';
import { QUESTION_REGEN_PER_WINDOW, QUESTION_REGEN_WINDOW_HOURS } from '@/constants/limits';
import type { MyQuestion, QuestionType } from '@/models';
import { confirm } from '@/navigation/confirm';

import { useExperienceQuestions, useRegenerate, useRetryQuestions } from '../hooks';
import { QUESTION_NO_NEW_TEXT, QUESTION_STATE_TEXT } from '../state';

const TYPE_LABEL: Record<QuestionType, string> = { write_more: '더 적어보기', try_next: '해볼 것', imagine: '상상해보기' };
const TYPE_ORDER: QuestionType[] = ['write_more', 'try_next', 'imagine'];

// TODO(기획): 확인 창 문구 임시 (12/27 하영). 서버는 새 생성이 끝나면 담지 않고 답 안 한 질문을 지움
const REGEN_LIMIT_TEXT = `${QUESTION_REGEN_WINDOW_HOURS}시간에 ${QUESTION_REGEN_PER_WINDOW}번`;

function MockQuestionButtons() {
  const { mode } = useSession();
  const qc = useQueryClient();
  if (mode !== 'fake') return null;
  const set = (s: QuestionScenario) => {
    setMockQuestionScenario(s);
    void qc.resetQueries({ queryKey: queryKeys.myQuestions.all });
  };
  return (
    <Stack gap={1}>
      <Txt variant="detailB" color="secondary">개발용 · mock 질문 상태 (가짜 세션에서만)</Txt>
      <Stack row wrap gap={2}>
        {QUESTION_SCENARIOS.map((s) => (
          <TextButton key={s} size="small" label={s} onPress={() => set(s)} />
        ))}
      </Stack>
    </Stack>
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

function Questions({ questions }: { questions: MyQuestion[] }) {
  const open = (id: string) => router.push({ pathname: '/question/[id]', params: { id } } as unknown as Href); // 더 적어보기는 그 화면이 답하기로 넘김
  return (
    <Stack gap={6}>
      {TYPE_ORDER.map((t) => {
        const list = questions.filter((q) => q.type === t); // 모르는 type('unknown')은 숨김 (API 명세 1.3)
        if (!list.length) return null;
        return (
          <Section key={t} title={`${TYPE_LABEL[t]} ${list.length}`}>
            {list.map((q) => (
              <Stack key={q.id} gap={1}>
                {t === 'write_more' ? (
                  <ListRow title={q.text} detail={q.answer ? `내 답 · ${q.answer}` : undefined} accessibilityLabel={q.text} onPress={() => open(q.id)} />
                ) : (
                  <QuestionCard type={t} text={q.text} onPress={() => open(q.id)} />
                )}
                <Txt variant="detailM" color="secondary">
                  {[q.saved ? '담음' : null, `출처 · ${q.source}`].filter(Boolean).join(' · ')}
                </Txt>
              </Stack>
            ))}
          </Section>
        );
      })}
    </Stack>
  );
}

function Body({ experienceId }: { experienceId: string }) {
  const { mode } = useSession();
  const { query, state, restartPolling } = useExperienceQuestions(experienceId);
  const regenerate = useRegenerate();
  const retry = useRetryQuestions();
  const busy = regenerate.isPending || retry.isPending;
  const cost = __DEV__ && mode === 'real' ? ' (💰 Claude 호출)' : '';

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

  if (query.isPending) return <Skeleton />;
  if (query.isError) return <Result type="error" title="질문을 못 불러왔어요" description={errorText(query.error)} action={{ label: '다시 불러오기', onPress: () => void query.refetch() }} />;
  const data = query.data;
  if (!state) return null;
  const again = state.canRetry && !retryNotFound;
  const create = retryNotFound || (state.canRegenerate && state.kind === 'expired');
  return (
    <Stack gap={5}>
      {QUESTION_STATE_TEXT[state.kind] ? <InlineNotice text={QUESTION_STATE_TEXT[state.kind]} /> : null}
      {state.noNew ? <InlineNotice text={QUESTION_NO_NEW_TEXT} /> : null}
      <Questions questions={data.questions} />
      {state.kind === 'done' && !data.questions.length ? <Txt color="secondary">이 기록에서 나온 질문이 없어요</Txt> : null}

      {again ? <ButtonRow primary={{ label: `다시 시도${cost}`, disabled: busy, onPress: runRetry }} /> : null}
      {create ? <ButtonRow primary={{ label: `질문 만들기${cost}`, disabled: busy, onPress: () => void runRegenerate(false) }} /> : null}
      {state.canRegenerate && state.kind === 'done' ? <ButtonRow secondary={{ label: `질문 다시 만들기${cost}`, disabled: busy, onPress: () => void runRegenerate(true) }} /> : null}
      {busy ? <Txt color="secondary">보내는 중…</Txt> : null}
      {regenerate.isSuccess && regenerate.data.note ? <Txt>{regenerate.data.note}</Txt> : null}
      {regenerate.isError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">다시 만들지 못했어요 — {errorText(regenerate.error)}</Txt> : null}
      {retry.isError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{retryNotFound ? '만들던 기록이 없어요. 질문 만들기를 눌러 주세요' : `다시 시도하지 못했어요 — ${errorText(retry.error)}`}</Txt> : null}
      {__DEV__ ? (
        <Txt variant="detailM" color="secondary">
          개발용 · 상태 {state.kind} · batch {data.batch ? `${data.batch.generation}번째 ${data.batch.status}${data.batch.failureReason ? ` (${data.batch.failureReason})` : ''}` : '없음'} · {query.isFetching ? '읽는 중' : state.poll ? '3초마다 다시 읽음' : '다시 읽기 멈춤'}
        </Txt>
      ) : null}
    </Stack>
  );
}

export function ExperienceQuestionsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Screen>
      <Header title="이 경험의 질문" onBack={() => (router.canGoBack() ? router.back() : router.replace('/archive' as Href))} />
      <ScreenScroll>
        {id ? <Body experienceId={id} /> : null}
        {id && __DEV__ ? <MockQuestionButtons /> : null}
      </ScreenScroll>
    </Screen>
  );
}
