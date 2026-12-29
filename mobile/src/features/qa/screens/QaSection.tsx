// 카드 Q&A 목록 view (QA-01 · QA-04). 로직은 useCardQa. 디자인(피그마 QA-01·04)이 오면 이 파일만
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';

import type { Card, CardQa } from '@/models';
import { Hint, LinkText, Sheet, WIRE } from '@/ui/wire';

import { MENU_LABEL, useCardQa } from '../useCardQa';

type Props = { card: Card; qa: CardQa[]; focusQaId: string | null; onFocusLayout?: (y: number) => void };

export function QaSection({ card, qa, focusQaId, onFocusLayout }: Props) {
  const a = useCardQa(card, qa, focusQaId);
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ fontSize: 16, fontWeight: '600', color: WIRE.ink }}>질문 {a.count}개</Text>
      {a.waitingCount ? <Text style={{ fontSize: 13, color: WIRE.sub }}>답변을 기다리는 질문 {a.waitingCount}개 · 나도 궁금해요가 많은 순이에요</Text> : null}
      {!a.count ? <Text style={{ color: WIRE.sub }}>{a.ownerView ? '아직 받은 질문이 없어요' : '아직 질문이 없어요. 처음으로 물어보세요'}</Text> : null}
      {a.writeError ? <Hint>{a.writeError}</Hint> : null}
      {a.rows.map((r) => (
        <View
          key={r.qa.id}
          onLayout={r.focused && onFocusLayout ? (e: LayoutChangeEvent) => onFocusLayout(e.nativeEvent.layout.y) : undefined}
          style={{ gap: 8, padding: 12, borderRadius: 10, backgroundColor: r.focused ? '#EEF2FA' : '#F4F4F6', borderWidth: r.focused ? 1 : 0, borderColor: '#6680B9' }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: r.avatar.color, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 13, color: WIRE.ink }}>{r.avatar.letter}</Text>
            </View>
            <Text style={{ flex: 1, fontSize: 13, color: WIRE.ink }}>
              {r.qa.askerNickname}
              {r.qa.isMine ? ' · 내 질문' : ''}
              <Text style={{ color: WIRE.sub }}> · {r.date}</Text>
            </Text>
            {r.questionMenu.length ? <MoreButton label="질문 메뉴" onPress={() => a.openMenu({ qa: r.qa, part: 'question' })} /> : null}
          </View>
          <Text style={{ color: WIRE.ink }}>{r.qa.question}</Text>
          {/* QA-01-⑤ 나도 궁금해요 ︿ — 내 질문·작성자는 숫자만 */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`나도 궁금해요 ${r.qa.curiousCount}${r.qa.iCurious ? ', 누름' : ''}`}
            disabled={!r.canCurious}
            onPress={() => a.toggleCurious(r.qa)}
            style={{ alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: r.qa.iCurious ? WIRE.ink : WIRE.line }}
          >
            <Text style={{ fontSize: 12, color: r.canCurious ? WIRE.ink : WIRE.sub }}>︿ 나도 궁금해요 {r.qa.curiousCount}</Text>
          </Pressable>
          <Answer row={r} a={a} />
        </View>
      ))}
      <Sheet visible={!!a.menu} onClose={a.closeMenu} title={a.menu?.part === 'answer' ? '답변' : '질문'}>
        {(a.menu ? (a.menu.part === 'answer' ? a.rows.find((r) => r.qa.id === a.menu!.qa.id)?.answerMenu : a.rows.find((r) => r.qa.id === a.menu!.qa.id)?.questionMenu) ?? [] : []).map((item) => (
          <Pressable key={item} accessibilityRole="button" onPress={() => a.runMenu(item)} style={{ paddingVertical: 12 }}>
            <Text style={{ fontSize: 16, color: WIRE.ink }}>{MENU_LABEL[item]}</Text>
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}

type A = ReturnType<typeof useCardQa>;

function Answer({ row: r, a }: { row: A['rows'][number]; a: A }) {
  if (r.qa.answerHidden) return <Text style={{ fontSize: 13, color: WIRE.sub }}>신고한 답변이에요 · 검토 중이에요</Text>;
  if (r.qa.answer === null)
    return (
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 13, color: WIRE.sub }}>답변을 기다리고 있어요</Text>
        {!a.ownerView && a.showSimilar ? <LinkText title="비슷한 경험 보기 ›" onPress={a.showSimilar} /> : null}
        {r.canAnswer ? <LinkText title="답변 달기" onPress={() => a.startAnswer(r.qa)} /> : null}
      </View>
    );
  return (
    <View style={{ gap: 6, marginLeft: 12, paddingLeft: 10, borderLeftWidth: 2, borderColor: WIRE.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color: 'white', backgroundColor: '#6680B9', borderRadius: 4, overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 2 }}>작성자 답변</Text>
        {a.ownerView ? <Text style={{ fontSize: 12, color: WIRE.ink }}>나</Text> : null}
        {r.qa.answerEdited ? <Text style={{ fontSize: 12, color: WIRE.sub }}>수정됨</Text> : null}
        <View style={{ flex: 1 }} />
        {r.answerMenu.length ? <MoreButton label="답변 메뉴" onPress={() => a.openMenu({ qa: r.qa, part: 'answer' })} /> : null}
      </View>
      <Text style={{ color: WIRE.ink }}>{r.qa.answer}</Text>
      {/* QA-01-③ 👍 — 수는 모두에게, 누르면 이유 고르기(QA-03). 남겼거나 작성자면 수만 */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`도움이 됐어요 ${r.qa.helpfulCount}${r.qa.iHelpful ? ', 남김' : ''}`}
        disabled={!r.canHelpful}
        onPress={() => a.openHelpful(r.qa)}
        style={{ alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: r.qa.iHelpful ? WIRE.ink : WIRE.line }}
      >
        <Text style={{ fontSize: 12, color: r.canHelpful || r.qa.iHelpful ? WIRE.ink : WIRE.sub }}>👍 도움이 됐어요 {r.qa.helpfulCount}</Text>
      </Pressable>
      {a.ownerView && r.qa.helpfulReasons.length ? (
        <View style={{ gap: 2 }}>
          {r.qa.helpfulReasons.map((h, i) => (
            <Text key={`${h.chip}-${i}`} style={{ fontSize: 12, color: WIRE.sub }}>
              · {h.chip}
              {h.text ? ` — ${h.text}` : ''}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function MoreButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={12} onPress={onPress}>
      <Text style={{ fontSize: 18, color: WIRE.sub }}>⋯</Text>
    </Pressable>
  );
}
