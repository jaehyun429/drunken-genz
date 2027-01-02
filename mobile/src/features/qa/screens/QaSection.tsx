// 카드 Q&A 목록 view (QA-01 · QA-04). 로직은 useCardQa. 시안은 기획 와이어만 — 부품·토큰으로 (M-14·M-16)
import { View, type LayoutChangeEvent } from 'react-native';

import { Badge, BottomSheet, CountButton, Divider, IconButton, LetterAvatar, SheetRow, Stack, Surface, TextButton, Txt } from '@/components';
import type { Card, CardQa } from '@/models';

import { MENU_LABEL, useCardQa } from '../useCardQa';

type Props = { card: Card; qa: CardQa[]; focusQaId: string | null; onFocusLayout?: (y: number) => void };

export function QaSection({ card, qa, focusQaId, onFocusLayout }: Props) {
  const a = useCardQa(card, qa, focusQaId);
  const menuRow = a.menu ? a.rows.find((r) => r.qa.id === a.menu!.qa.id) : undefined;
  const menuItems = (a.menu?.part === 'answer' ? menuRow?.answerMenu : menuRow?.questionMenu) ?? [];
  return (
    <Stack gap={3}>
      <Txt variant="heading4B" accessibilityRole="header">질문 {a.count}개</Txt>
      {a.waitingCount ? <Txt variant="detailM" color="secondary">답변을 기다리는 질문 {a.waitingCount}개 · 나도 궁금해요가 많은 순이에요</Txt> : null}
      {!a.count ? <Txt color="secondary">{a.ownerView ? '아직 받은 질문이 없어요' : '아직 질문이 없어요. 처음으로 물어보세요'}</Txt> : null}
      {a.writeError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.writeError}</Txt> : null}
      {a.rows.map((r) => (
        // 알림에서 온 질문(?qa=)은 파란 바탕으로 강조
        <View key={r.qa.id} onLayout={r.focused && onFocusLayout ? (e: LayoutChangeEvent) => onFocusLayout(e.nativeEvent.layout.y) : undefined}>
          <Surface tone={r.focused ? 'blue' : 'default'} gap={3}>
            <Stack row gap={2} align="center">
              <LetterAvatar letter={r.avatar.letter} color={r.avatar.color} />
              <Txt variant="detailB" flex>
                {r.qa.askerNickname}
                {r.qa.isMine ? ' · 내 질문' : ''}
                <Txt variant="detailM" color="secondary"> · {r.date}</Txt>
              </Txt>
              {r.questionMenu.length ? <IconButton icon="meatball" label="질문 메뉴" onPress={() => a.openMenu({ qa: r.qa, part: 'question' })} /> : null}
            </Stack>
            <Txt variant="bodyB">{r.qa.question}</Txt>
            {/* QA-01-⑤ 나도 궁금해요 — 내 질문·작성자는 숫자만 */}
            <CountButton label="나도 궁금해요" count={r.qa.curiousCount} active={r.qa.iCurious} disabled={!r.canCurious} onPress={() => a.toggleCurious(r.qa)} />
            <Answer row={r} a={a} />
          </Surface>
        </View>
      ))}
      <BottomSheet visible={!!a.menu} onClose={a.closeMenu} title={a.menu?.part === 'answer' ? '답변' : '질문'}>
        {menuItems.map((item) => (
          <SheetRow key={item} label={MENU_LABEL[item]} danger={item === 'delete' || item === 'deleteAnswer'} onPress={() => a.runMenu(item)} />
        ))}
      </BottomSheet>
    </Stack>
  );
}

type A = ReturnType<typeof useCardQa>;

function Answer({ row: r, a }: { row: A['rows'][number]; a: A }) {
  if (r.qa.answerHidden) return <Txt variant="detailM" color="secondary">신고한 답변이에요 · 검토 중이에요</Txt>;
  if (r.qa.answer === null)
    return (
      <Stack gap={1}>
        <Txt variant="detailM" color="secondary">답변을 기다리고 있어요</Txt>
        {!a.ownerView && a.showSimilar ? <TextButton label="비슷한 경험 보기" showChevron onPress={a.showSimilar} /> : null}
        {r.canAnswer ? <TextButton label="답변 달기" showChevron onPress={() => a.startAnswer(r.qa)} /> : null}
      </Stack>
    );
  return (
    <>
      <Divider />
      <Stack gap={2}>
        <Stack row gap={2} align="center">
          <Badge label="작성자 답변" color="blue" size="small" />
          <Txt variant="detailM" color="secondary" flex>
            {[a.ownerView ? '나' : null, r.qa.answerEdited ? '수정됨' : null].filter(Boolean).join(' · ')}
          </Txt>
          {r.answerMenu.length ? <IconButton icon="meatball" label="답변 메뉴" onPress={() => a.openMenu({ qa: r.qa, part: 'answer' })} /> : null}
        </Stack>
        <Txt>{r.qa.answer}</Txt>
        {/* QA-01-③ — 수는 모두에게, 누르면 이유 고르기(QA-03). 남겼거나 작성자면 수만 */}
        <CountButton label="도움이 됐어요" count={r.qa.helpfulCount} active={r.qa.iHelpful} disabled={!r.canAnswerHelpful} onPress={() => a.openAnswerHelpful(r.qa)} />
        {a.ownerView
          ? r.qa.helpfulReasons.map((h, i) => (
              <Txt key={`${h.chip}-${i}`} variant="detailM" color="secondary">
                · {h.chip}
                {h.text ? ` — ${h.text}` : ''}
              </Txt>
            ))
          : null}
      </Stack>
    </>
  );
}
