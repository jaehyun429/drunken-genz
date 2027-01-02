// /question/[id]/answer — 더 적어보기 답 view (N8, sheet). 로직은 useQuestionAnswer. 디자인 오면 이 파일만

import { ButtonRow, Header, Screen, ScreenScroll, Surface, TextArea, Txt } from '@/components';

import { useReportMenu } from '@/features/qa/screens/ReportMenu';

import { useQuestionAnswer } from '../useQuestionAnswer';

export function QuestionAnswerScreen() {
  const a = useQuestionAnswer();
  const report = useReportMenu(a.questionId ? [{ label: '이 질문 신고하기', targetType: 'ai_question', targetId: a.questionId }] : []);
  return (
    <Screen edges={['bottom']}>
      <Header title="더 적어보기" onBack={a.close} action={report.action} />
      <ScreenScroll gap={3}>
        {a.loading ? <Txt>불러오는 중…</Txt> : null}
        {a.loadError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.loadError}</Txt> : null}
        {a.notWriteMore ? <Txt variant="detailM" color="secondary">더 적어보기 질문이 아니에요</Txt> : null}
        {!a.loading && !a.loadError && !a.notWriteMore ? (
          <>
            <Surface tone="blue">
              <Txt variant="bodyB">{a.questionText}</Txt>
              {a.from ? <Txt variant="detailM" color="secondary">{a.from}</Txt> : null}
            </Surface>
            <TextArea value={a.text} onChangeText={a.setText} placeholder="한 줄로 적어 주세요" accessibilityLabel="답" maxLength={a.max} />
            <Txt variant="detailM" color="secondary">
              적으면 질문과 관련 경험을 더 잘 찾아드려요
            </Txt>
            {a.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.saveError}</Txt> : null}
            <ButtonRow primary={{ label: a.saving ? '저장하는 중…' : a.answered ? '고쳐서 저장' : '저장', disabled: !a.canSave, onPress: a.save }} />
          </>
        ) : null}
      </ScreenScroll>
      {report.sheet}
    </Screen>
  );
}
