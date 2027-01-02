// /experience/[id]/summarize — 기록 확인 view (REC-08). 로직은 useRecordReview — 디자인(P3)이 오면 이 파일만 갈아엎는다

import { BottomCta, Chip, ChipGroup, Header, Screen, ScreenFooter, ScreenScroll, Stack, Surface, TextButton, TextField, Txt } from '@/components';
import { QUESTION_STATE_TEXT } from '@/features/question/state';

import { useRecordReview } from '../useRecordReview';

export function RecordReviewScreen() {
  const r = useRecordReview();
  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="기록 확인" onBack={r.skip} right={<TextButton label="건너뛰기" onPress={r.skip} />} />
      <ScreenScroll gap={4}>
        {r.experience.isPending || !r.fields ? <Txt>불러오는 중…</Txt> : null}
        {r.experience.isError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">기록을 못 불러왔어요</Txt> : null}
        {r.fields ? (
          <>
            <Stack gap={1}>
              <Txt variant="heading3B">이렇게 이해했어요</Txt>
              <Txt color="secondary">고른 버블이에요. 맞지 않으면 눌러서 바꿔요.</Txt>
            </Stack>
            {/* REC-08-① 이해한 내용: 고른 칩이 켜진 채, 눌러서 끄고 켬 */}
            <Surface>
              {r.groups.map((g) => (
                <Stack gap={2} key={g.key}>
                  <Txt variant="detailB" color="secondary">{g.title}</Txt>
                  <ChipGroup>
                    {g.chips.map((c) => (
                      <Chip key={c.label} label={c.label} selected={c.selected} onPress={() => r.toggle(g.key, c.label)} />
                    ))}
                  </ChipGroup>
                </Stack>
              ))}
              {r.limitHit ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">한 일은 3개, 상황·감정은 2개까지 고를 수 있어요</Txt> : null}
              {/* TODO(소윤): /summarize 가 생기면 한 줄·보강에서 AI 가 찾은 칩을 켜고 '자동' 표시 */}
              <Txt variant="detailM" color="secondary">한 줄에서 버블을 찾아 주는 AI 는 준비 중이에요. 지금은 고른 버블만 보여요</Txt>
            </Surface>
            {/* REC-08-② 더 적어보기 (선택, 최대 2) */}
            <Surface tone="blue">
              <Txt variant="bodyB">더 적어보기 (선택)</Txt>
              {r.writeMore.length ? (
                r.writeMore.map((q) => (
                  <Stack gap={2} key={q.id}>
                    <Txt>{q.text}</Txt>
                    <TextField value={r.answers[q.id] ?? ''} onChangeText={(t) => r.setAnswer(q.id, t)} placeholder="한 줄로 적어보기" accessibilityLabel={q.text} />
                  </Stack>
                ))
              ) : (
                <Txt color="secondary">{r.questionsState && r.questionsState.kind !== 'done' ? QUESTION_STATE_TEXT[r.questionsState.kind] : '지금은 더 적어볼 질문이 없어요'}</Txt>
              )}
              <Txt variant="detailM" color="secondary">적으면 질문과 관련 경험을 더 잘 찾아드려요 · 넘긴 질문은 홈에 남아요</Txt>
            </Surface>
            {/* REC-08-③ 내가 쓴 원문 */}
            {r.oneLiner || r.originals.length ? (
              <Surface>
                <Txt variant="detailB" color="secondary">내가 쓴 한 줄</Txt>
                {r.oneLiner ? <Txt>“{r.oneLiner}”</Txt> : null}
                {r.originals.map((o) => (
                  <Txt color="secondary" key={o}>
                    {o}
                  </Txt>
                ))}
              </Surface>
            ) : null}
            {r.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{r.error}</Txt> : null}
          </>
        ) : null}
      </ScreenScroll>
      {/* REC-08-④ */}
      <ScreenFooter>
        <BottomCta secondary={{ label: '수정할게요', onPress: r.edit }} primary={{ label: r.saving ? '저장 중…' : r.changed ? '맞아요 (바꾼 것 저장)' : '맞아요', disabled: r.saving || !r.fields, onPress: () => void r.confirm() }} />
      </ScreenFooter>
    </Screen>
  );
}
