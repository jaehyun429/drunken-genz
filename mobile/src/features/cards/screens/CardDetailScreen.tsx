// /card/[id] — 경험 카드 상세 (지은님 프로토타입 EXP-02, 12/27 와이어프레임)
// 연결된 질문 배너 → 제목·태그 → 공식 활동 정보 → 태그 요약(한 일·조건·상황·느낀 점) → 원문 펼치기 → 반응 → Q&A → 질문 남기기
// 데이터: GET /cards/{id}, POST /reactions (서버, 지금은 늘 mock — src/api/index.ts). Q&A 모양은 #44 머지 뒤 바뀜 (ROADMAP)
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { REACTION_CHIPS, REACTION_HELPFUL } from '@/constants/choices';
import { CHIP_NOTE_MAX } from '@/constants/limits';
import { useMyQuestion } from '@/features/question/hooks';
import type { CardDetail } from '@/models';
import { Box, Chip, ChipWrap, Field, Hint, ScreenHeader, SubLabel, TypeTag, WIRE, WireButton } from '@/ui/wire';

import { conditionChips, cardPeriodLabel } from '../format';
import { useCardDetail, useReact } from '../hooks';

// TODO(기획): 문구 임시 (프로토타입 글자)
const REACTION_INFO = '남겨주신 반응으로 나와 더 잘 맞는 경험을 찾아드려요. 작성자에게는 경험을 더 나눌 힘이 돼요.';

export function CardDetailScreen() {
  const { id, fromQuestion: fromQuestionId } = useLocalSearchParams<{ id: string; fromQuestion?: string }>();
  // 탐색 질문에서 들어왔을 때만 배너 (EXP-02-①, ROUTING 4.6 ?fromQuestion=). 내 질문을 Supabase 에서 읽음 — 남의 것·없음이면 배너 없음
  const source = useMyQuestion(fromQuestionId || undefined);
  const fromQuestion = source.data?.text ?? null;
  const detail = useCardDetail(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/explore' as Href));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader
        title="경험 카드"
        onBack={back}
        right={
          detail.data && !detail.data.card.isMine ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="신고하기"
              hitSlop={12}
              onPress={() => router.push({ pathname: '/report', params: { targetType: 'experience', targetId: id } } as unknown as Href)}>
              <Text style={{ fontSize: 20, color: WIRE.sub }}>···</Text>
            </Pressable>
          ) : null
        }
      />
      {detail.isPending ? (
        <Text style={{ padding: 16 }}>불러오는 중…</Text>
      ) : detail.isError ? (
        // 비공개로 바뀌었거나 차단 관계 — 서버가 둘 다 404 (차단 티 안 나게). EXP-02-⑧, POL-17
        <View style={{ padding: 16 }}>
          <Hint>{isAppError(detail.error) && detail.error.code === 'NOT_FOUND' ? '비공개로 바뀐 경험이에요' : `카드를 못 불러왔어요 (${isAppError(detail.error) ? detail.error.code : ''})`}</Hint>
        </View>
      ) : (
        <CardBody id={id} d={detail.data} fromQuestion={fromQuestion} />
      )}
    </SafeAreaView>
  );
}

function CardBody({ id, d, fromQuestion }: { id: string; d: CardDetail; fromQuestion: string | null }) {
  const { card, body } = d;
  const [rawOpen, setRawOpen] = useState(false);
  const period = cardPeriodLabel(card.period);
  // 원문 ①②③ (EXP-02-③): 한 일 보강 → 상황 보강 → 한 줄
  const raw = [...Object.entries(body.didNotes), ...Object.entries(body.situationNotes)].map(([chip, note]) => `${chip}: ${note}`);
  if (card.oneLiner) raw.push(card.oneLiner);
  const askBlocked = card.isMine ? '내 카드예요' : !card.acceptQuestions ? '작성자가 질문을 받지 않아요' : null;
  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40 }}>
        {fromQuestion ? (
          <Box soft>
            <Text style={{ fontSize: 13, color: WIRE.sub }}>내 질문과 이어져요</Text>
            <Text style={{ fontSize: 16, color: WIRE.ink }}>{fromQuestion}</Text>
          </Box>
        ) : null}
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 22, fontWeight: '700', color: WIRE.ink }}>{card.activityName ?? '(이름 가림)'}</Text>
          <ChipWrap>
            {card.official?.verified ? <TypeTag label="인증된 활동" /> : null}
            {card.genre ? <TypeTag label={card.genre} /> : null}
            {period ? <TypeTag label={period} /> : null}
            {card.role ? <TypeTag label={card.role} /> : null}
          </ChipWrap>
          {card.blurred ? <Text style={{ fontSize: 13, color: WIRE.sub }}>ⓘ 익명 보호를 위해 일부 정보는 넓게 표시돼요</Text> : null}
        </View>

        {card.official ? (
          // 공식 활동 정보 (EXP-02-④). 프로토타입의 비용·사전 지식은 서버 응답에 없음 (명세_차이 B-09) → 있는 것만
          <Box soft>
            <Text style={{ fontWeight: '600', color: WIRE.ink }}>공식 활동 정보</Text>
            <Text style={{ color: WIRE.ink }}>활동 · {card.official.name}</Text>
            {card.official.org ? <Text style={{ color: WIRE.ink }}>주최 · {card.official.org}</Text> : null}
            {card.official.period ? <Text style={{ color: WIRE.ink }}>기수 · {card.official.period}기</Text> : null}
          </Box>
        ) : null}

        {/* 태그 요약 (EXP-02-②). '반응' → '느낀 점' (12/10, 읽는 사람의 반응과 구분) */}
        <Box>
          <TagGroup title="한 일" chips={card.didChips} />
          <TagGroup title="조건" chips={conditionChips(body.conditions)} />
          <TagGroup title="상황" chips={body.situationChips} />
          <TagGroup title="느낀 점" chips={body.emotionChips} />
        </Box>

        {raw.length ? (
          <Box>
            <Pressable accessibilityRole="button" accessibilityLabel={rawOpen ? '원문 접기' : '원문 펼치기'} onPress={() => setRawOpen((o) => !o)} style={{ flexDirection: 'row' }}>
              <Text style={{ flex: 1, fontWeight: '600', color: WIRE.ink }}>원문</Text>
              <Text style={{ color: WIRE.sub }}>{rawOpen ? '접기 ⌃' : '펼치기 ⌄'}</Text>
            </Pressable>
            {(rawOpen ? raw : raw.slice(0, 1)).map((line, i) => (
              <Text key={line} style={{ color: WIRE.ink }} numberOfLines={rawOpen ? undefined : 2}>
                {'①②③④⑤⑥⑦⑧⑨'[i] ?? '·'} {line}
              </Text>
            ))}
          </Box>
        ) : null}

        {body.flowSummary ? (
          <Box soft>
            <Text style={{ fontWeight: '600', color: WIRE.ink }}>흐름</Text>
            <Text style={{ color: WIRE.ink }}>{body.flowSummary}</Text>
          </Box>
        ) : null}

        {card.isMine ? null : <Reactions id={id} d={d} isMine={card.isMine} />}

        {/* Q&A (QA-01): 목록만 간단히. 익명 닉네임·나도 궁금해요·👍 화면은 회의 뒤 (ROADMAP) */}
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: WIRE.ink }}>질문 {d.qa.length}개</Text>
          {d.qa.map((qa) => (
            <Box key={qa.id} soft>
              <Text style={{ color: WIRE.ink }}>{qa.question}</Text>
              {qa.answerHidden ? (
                // 내가 신고한 답변 (#44·#46 소윤)
                <Text style={{ color: WIRE.sub }}>신고한 답변이에요</Text>
              ) : qa.answer ? (
                <Text style={{ color: WIRE.ink }}>작성자 답변 · {qa.answer}</Text>
              ) : (
                <Text style={{ color: WIRE.sub }}>{qa.status === 'no_answer' ? '답변이 없었어요' : '답변을 기다리고 있어요'}</Text>
              )}
            </Box>
          ))}
        </View>
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderColor: WIRE.line, padding: 16, gap: 6, flexDirection: 'row' }}>
        <WireButton
          title="질문 남기기"
          kind="secondary"
          disabled={!!askBlocked}
          onPress={() => router.push({ pathname: '/card/[id]/ask', params: { id } } as unknown as Href)}
        />
      </View>
      {askBlocked ? <Text style={{ textAlign: 'center', color: WIRE.sub, paddingBottom: 8 }}>{askBlocked}</Text> : null}
    </>
  );
}

function TagGroup({ title, chips }: { title: string; chips: string[] }) {
  if (!chips.length) return null;
  return (
    <View style={{ gap: 6 }}>
      <SubLabel>{title}</SubLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {chips.map((c) => (
          <Text key={c} style={{ backgroundColor: '#E2E2E6', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, fontSize: 13, color: WIRE.ink }}>
            {c}
          </Text>
        ))}
      </View>
    </View>
  );
}

// 반응 (EXP-02-⑥) — 도움이 됐어요 / 관련성이 부족해요 → "어떤 점이 달랐나요?"(선택). 작성자에게는 '도움이 됐어요' 수만
function Reactions({ id, d, isMine }: { id: string; d: CardDetail; isMine: boolean }) {
  const react = useReact(id);
  const [chip, setChip] = useState<string | null>(d.myReaction?.chip ?? null);
  const [note, setNote] = useState(d.myReaction?.note ?? '');
  const [infoOpen, setInfoOpen] = useState(false);
  const sent = d.myReaction && d.myReaction.chip === chip && (d.myReaction.note ?? '') === note;
  if (isMine)
    // 내 카드: 반응 칩 대신 받은 긍정 반응 수 (부정 반응은 작성자에게 안 보임)
    return <Text style={{ color: WIRE.sub }}>{REACTION_HELPFUL} {d.helpfulReactions ?? 0}</Text>;
  // 옛 칩(나도 그랬어 등)으로 남긴 반응은 고른 칩 없이 글로만 보여 줌 — 새로 고르면 바뀜
  const legacy = d.myReaction && !(REACTION_CHIPS as readonly string[]).includes(d.myReaction.chip) && chip === d.myReaction.chip;
  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="반응 안내" onPress={() => setInfoOpen((o) => !o)}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: WIRE.ink }}>이 경험은 나에게 ⓘ</Text>
      </Pressable>
      {infoOpen ? (
        <View style={{ backgroundColor: WIRE.ink, borderRadius: 8, padding: 12 }}>
          <Text style={{ color: WIRE.white }}>{REACTION_INFO}</Text>
        </View>
      ) : null}
      {legacy ? <Text style={{ fontSize: 13, color: WIRE.sub }}>예전에 남긴 반응 · {d.myReaction!.chip}</Text> : null}
      <ChipWrap>
        {REACTION_CHIPS.map((c) => (
          <Chip key={c} label={c} selected={chip === c} onPress={() => setChip(c)} />
        ))}
      </ChipWrap>
      {chip && !legacy ? (
        <>
          <Field value={note} onChangeText={setNote} placeholder="어떤 점이 달랐나요? (선택)" maxLength={CHIP_NOTE_MAX} />
          <View style={{ flexDirection: 'row' }}>
            <WireButton
              title={react.isPending ? '보내는 중…' : sent ? '남겼어요' : '반응 남기기'}
              disabled={react.isPending || !!sent}
              onPress={() => react.mutate({ chip, note: note.trim() || null })}
            />
          </View>
        </>
      ) : null}
      {isAppError(react.error) ? <Hint>반응을 못 남겼어요 ({react.error.code})</Hint> : null}
    </View>
  );
}
