// 내 카드 답변 입력창 view (QA-04a, 화면 아래). 로직은 useAnswerComposer. 시안 없음 — 부품·토큰으로
import { ButtonRow, Gutter, IconButton, ScreenFooter, Stack, TextArea, TextButton, Txt } from '@/components';
import type { Card, CardQa } from '@/models';

import { useAnswerComposer } from '../useAnswerComposer';

// 키보드 위 자리가 좁아 이보다 길면 칸 안에서 스크롤
const FIELD_MAX_HEIGHT = 140;

export function AnswerComposer({ card, qa, answerTo }: { card: Card; qa: CardQa[]; answerTo: string | null }) {
  const a = useAnswerComposer(card, qa, answerTo);
  if (a.missing)
    return (
      <ScreenFooter>
        <Gutter>
          <Txt variant="detailM" color="secondary">지금은 답할 수 없는 질문이에요</Txt>
          <TextButton label="닫기" onPress={a.dismissMissing} />
        </Gutter>
      </ScreenFooter>
    );
  if (!a.open) return null;
  return (
    <ScreenFooter>
      <Gutter gap={2}>
        {/* QA-04a-① 답변 대상 한 줄 + ✕ */}
        <Stack row gap={2} align="center">
          <Txt variant="detailM" color="secondary" numberOfLines={1} flex>
            {a.editing ? '답변 수정' : '답변'} · {a.question}
          </Txt>
          <IconButton icon="close" label="답변 쓰기 닫기" onPress={() => void a.cancel()} />
        </Stack>
        {/* QA-04a-② '모두에게 공개돼요' 항상 */}
        <TextArea value={a.text} onChangeText={a.setText} accessibilityLabel="답변" placeholder="답변을 적어 주세요" help="모두에게 공개돼요" maxLength={a.max} maxHeight={FIELD_MAX_HEIGHT} autoFocus />
        {[a.problem, a.piiWarning, a.error].filter(Boolean).map((m) => (
          <Txt key={m} variant="detailM" color="error" accessibilityLiveRegion="polite">{m}</Txt>
        ))}
        <ButtonRow primary={{ label: a.busy ? '등록하는 중…' : a.editing ? '수정하기' : '등록', disabled: !a.canSubmit, onPress: a.submit }} />
      </Gutter>
    </ScreenFooter>
  );
}
