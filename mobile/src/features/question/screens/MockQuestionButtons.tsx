// 개발용: 가짜 세션에서 질문 상태를 바꿔 보는 버튼. ExperienceQuestionsScreen 이 __DEV__ 안에서만 require 한다
import { useQueryClient } from '@tanstack/react-query';

import { QUESTION_SCENARIOS, setMockQuestionScenario, type QuestionScenario } from '@/api/mock/questions';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import { Stack, TextButton, Txt } from '@/components';

export function MockQuestionButtons() {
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
