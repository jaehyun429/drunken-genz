// /card/[id] — 경험 카드 상세 (지은님 프로토타입 EXP-02, 12/27 와이어프레임)
// 연결된 질문 배너 → 제목·태그 → 공식 활동 정보 → 태그 요약(한 일·조건·상황·느낀 점) → 원문 펼치기 → 반응 → Q&A → 질문 남기기
// 데이터: GET /cards/{id}, 반응은 CardReactions
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View, type ScrollViewInstance } from 'react-native';

import { errorText, isAppError } from '@/api';
import { Badge, BottomCta, GenreBadge, Header, LabeledText, Result, Screen, ScreenFooter, ScreenScroll, Skeleton, Stack, Surface, TagRow, TextButton, Txt } from '@/components';
import { AnswerComposer } from '@/features/qa/screens/AnswerComposer';
import { QaSection } from '@/features/qa/screens/QaSection';
import { useReportMenu } from '@/features/qa/screens/ReportMenu';
import { useMyQuestion } from '@/features/question/hooks';
import { CardReach } from '@/features/reach/screens/CardReach';
import type { CardDetail } from '@/models';

import { conditionChips, cardPeriodLabel } from '../format';
import { useCardDetail } from '../hooks';

import { CardReactions } from './CardReactions';

export function CardDetailScreen() {
  const { id, fromQuestion: fromQuestionId, qa, answerTo } = useLocalSearchParams<{ id: string; fromQuestion?: string; qa?: string; answerTo?: string }>();
  // 이 질문으로 스크롤·강조 (?qa= 알림·활동 페이지에서, ?answerTo= 답변 쓰기 QA-04a)
  const focusQaId = answerTo || qa || null;
  // 탐색 질문에서 들어왔을 때만 배너 (EXP-02-①, ROUTING 4.6 ?fromQuestion=). 내 질문을 Supabase 에서 읽음 — 남의 것·없음이면 배너 없음
  const source = useMyQuestion(fromQuestionId || undefined);
  const fromQuestion = source.data?.text ?? null;
  const detail = useCardDetail(id);
  // 남의 카드에만 ⋯ 신고 (01/02). 사람 id 를 모르니 작성자도 카드 id 로
  const report = useReportMenu(
    detail.data && !detail.data.card.isMine
      ? [
          { label: '이 경험 신고하기', targetType: 'card', targetId: id },
          { label: '작성자 신고·차단하기', targetType: 'user', targetId: id },
        ]
      : [],
  );
  const back = () => (router.canGoBack() ? router.back() : router.replace('/explore' as Href));
  return (
    <Screen>
      <Header title="경험 카드" onBack={back} action={report.action} />
      {detail.isPending ? (
        <ScreenScroll>
          <Skeleton />
        </ScreenScroll>
      ) : detail.isError ? (
        <ScreenScroll>
          {/* 비공개로 바뀌었거나 차단 관계 — 서버가 둘 다 404 (차단 티 안 나게). EXP-02-⑧, POL-17 */}
          {isAppError(detail.error) && detail.error.code === 'NOT_FOUND' ? (
            <Result title="비공개로 바뀐 경험이에요" />
          ) : (
            <Result type="error" title="카드를 못 불러왔어요" description={errorText(detail.error)} action={{ label: '다시 시도', onPress: () => void detail.refetch() }} />
          )}
        </ScreenScroll>
      ) : (
        <CardBody id={id} d={detail.data} fromQuestion={fromQuestion} focusQaId={focusQaId} answerTo={answerTo || null} />
      )}
      {report.sheet}
    </Screen>
  );
}

function CardBody({ id, d, fromQuestion, focusQaId, answerTo }: { id: string; d: CardDetail; fromQuestion: string | null; focusQaId: string | null; answerTo: string | null }) {
  const { card, body } = d;
  const [rawOpen, setRawOpen] = useState(false);
  // ?qa=·?answerTo= 질문으로 한 번 스크롤 (Q&A 묶음 위치 + 그 안의 줄 위치)
  const scroll = useRef<ScrollViewInstance>(null);
  const [qaTop, setQaTop] = useState<number | null>(null);
  const [rowTop, setRowTop] = useState<number | null>(null);
  const scrolledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!focusQaId || qaTop === null || rowTop === null || scrolledFor.current === focusQaId) return;
    scrolledFor.current = focusQaId;
    scroll.current?.scrollTo({ y: Math.max(0, qaTop + rowTop - 80), animated: true });
  }, [focusQaId, qaTop, rowTop]);
  const period = cardPeriodLabel(card.period);
  // 원문 ①②③ (EXP-02-③): 한 일 보강 → 상황 보강 → 한 줄
  const raw = [...Object.entries(body.didNotes), ...Object.entries(body.situationNotes)].map(([chip, note]) => `${chip}: ${note}`);
  if (card.oneLiner) raw.push(card.oneLiner);
  const askBlocked = card.isMine ? '내 카드예요' : !card.acceptQuestions ? '작성자가 질문을 받지 않아요' : null;
  return (
    <>
      <ScreenScroll gap={5} scrollRef={scroll}>
        {fromQuestion ? (
          <Surface tone="blue">
            <LabeledText label="내 질문과 이어져요" values={[fromQuestion]} />
          </Surface>
        ) : null}
        <Stack gap={2}>
          <Txt variant="heading3B" accessibilityRole="header">{card.activityName ?? '(이름 가림)'}</Txt>
          <Txt color="secondary">{[period, card.role].filter(Boolean).join(' · ')}</Txt>
          <Stack row wrap gap={1}>
            {card.official?.verified ? <Badge label="인증된 활동" color="blue" type="weak" /> : null}
            {card.genre ? <GenreBadge value={card.genre} /> : null}
          </Stack>
          {card.blurred ? <Txt variant="detailM" color="secondary">익명 보호를 위해 일부 정보는 넓게 표시돼요</Txt> : null}
        </Stack>

        {card.official ? (
          // 공식 활동 정보 (EXP-02-④). 01/02 결정: 주최 + 공식 페이지 링크만 (비용·사전 지식은 안 만듦, B-09). TODO(소윤): 응답에 URL 이 생기면 "공식 페이지 보기" (B-23)
          <Surface tone="blue">
            <Txt variant="bodyB">공식 활동 정보</Txt>
            <LabeledText label="활동" values={[card.official.name]} />
            <LabeledText label="주최" values={[card.official.org]} />
            <LabeledText label="기수" values={[card.official.period ? `${card.official.period}기` : null]} />
          </Surface>
        ) : null}

        {/* 태그 요약 (EXP-02-②). '반응' → '느낀 점' (12/10, 읽는 사람의 반응과 구분) */}
        <Surface gap={4}>
          <TagRow title="한 일" tags={card.didChips} />
          <TagRow title="조건" tags={conditionChips(body.conditions)} />
          <TagRow title="상황" tags={body.situationChips} />
          <TagRow title="느낀 점" tags={body.emotionChips} />
        </Surface>

        {raw.length ? (
          <Surface>
            <Stack row align="center">
              <Txt variant="bodyB" flex>원문</Txt>
              <TextButton size="small" label={rawOpen ? '접기' : '펼치기'} accessibilityLabel={rawOpen ? '원문 접기' : '원문 펼치기'} onPress={() => setRawOpen((o) => !o)} />
            </Stack>
            {(rawOpen ? raw : raw.slice(0, 1)).map((line, i) => (
              <Txt key={line} numberOfLines={rawOpen ? undefined : 2}>
                {'①②③④⑤⑥⑦⑧⑨'[i] ?? '·'} {line}
              </Txt>
            ))}
          </Surface>
        ) : null}

        {body.flowSummary ? (
          <Surface tone="blue">
            <LabeledText label="흐름" values={[body.flowSummary]} />
          </Surface>
        ) : null}

        {/* 내 카드에는 반응을 못 남김 — 대신 닿은 곳 (EXP-02a) */}
        {card.isMine ? <CardReach experienceId={id} helpedFallback={d.helpfulReactions ?? 0} /> : <CardReactions id={id} d={d} />}

        {/* Q&A (QA-01 방문자 · QA-04 작성자) — features/qa */}
        <View onLayout={(e) => setQaTop(e.nativeEvent.layout.y)}>
          <QaSection card={card} qa={d.qa} focusQaId={focusQaId} onFocusLayout={setRowTop} />
        </View>
      </ScreenScroll>
      {/* 내 카드 + ?answerTo= → 답변 입력창 (QA-04a), 아니면 질문 남기기 */}
      {card.isMine && answerTo ? (
        <AnswerComposer card={card} qa={d.qa} answerTo={answerTo} />
      ) : (
        <ScreenFooter>
          <BottomCta primary={{ label: '질문 남기기', disabled: !!askBlocked, onPress: () => router.push({ pathname: '/card/[id]/ask', params: { id } } as unknown as Href) }} />
          {askBlocked ? <Txt variant="detailM" color="secondary" center>{askBlocked}</Txt> : null}
        </ScreenFooter>
      )}
    </>
  );
}
