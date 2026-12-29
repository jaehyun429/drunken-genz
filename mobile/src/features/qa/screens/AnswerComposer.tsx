// 내 카드 답변 입력창 view (QA-04a, 화면 아래). 로직은 useAnswerComposer. 디자인 오면 이 파일만
import { Pressable, Text, View } from 'react-native';

import type { Card, CardQa } from '@/models';
import { Field, Hint, LinkText, WIRE, WireButton } from '@/ui/wire';

import { useAnswerComposer } from '../useAnswerComposer';

export function AnswerComposer({ card, qa, answerTo }: { card: Card; qa: CardQa[]; answerTo: string | null }) {
  const a = useAnswerComposer(card, qa, answerTo);
  if (a.missing)
    return (
      <View style={{ borderTopWidth: 1, borderColor: WIRE.line, padding: 16, gap: 6 }}>
        <Hint>지금은 답할 수 없는 질문이에요</Hint>
        <LinkText title="닫기" onPress={a.dismissMissing} />
      </View>
    );
  if (!a.open) return null;
  return (
    <View style={{ borderTopWidth: 1, borderColor: WIRE.line, padding: 12, gap: 8, backgroundColor: WIRE.white }}>
      {/* QA-04a-① 답변 대상 한 줄 + ✕ */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, color: WIRE.sub }}>
          {a.editing ? '답변 수정' : '답변'} · {a.question}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="답변 쓰기 닫기" hitSlop={12} onPress={() => void a.cancel()}>
          <Text style={{ fontSize: 18, color: WIRE.sub }}>✕</Text>
        </Pressable>
      </View>
      <Field value={a.text} onChangeText={a.setText} placeholder="모두에게 공개돼요" multiline maxLength={a.max + 50} invalid={!!a.problem} autoFocus style={{ minHeight: 80, maxHeight: 180, textAlignVertical: 'top' }} />
      {/* QA-04a-② '모두에게 공개돼요' 항상 */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12, color: WIRE.sub }}>모두에게 공개돼요</Text>
        <Text style={{ fontSize: 12, color: a.problem ? WIRE.ink : WIRE.sub }}>
          {a.count}/{a.max}
        </Text>
      </View>
      {a.problem ? <Hint>{a.problem}</Hint> : null}
      {a.piiWarning ? <Hint>{a.piiWarning}</Hint> : null}
      {a.error ? <Hint>{a.error}</Hint> : null}
      <WireButton title={a.busy ? '등록하는 중…' : a.editing ? '수정하기' : '등록'} onPress={a.submit} disabled={!a.canSubmit} />
    </View>
  );
}
