// 탐색 공통 조각 (지은님 프로토타입 EXP-01·01c·01d·01e, 12/27 와이어프레임). 디자인은 P3
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { isAppError } from '@/api';
import { QUESTION_DONE_ANSWER_MAX, QUESTION_SAVE_MAX, RELATED_SLOW_NOTICE_MS } from '@/constants/limits';
import { cardMetaLine } from '@/features/cards/format';
import { doneAnswerPatch } from './memo';
import { useUpdateQuestion } from '@/features/question/hooks';
import type { Card, MyExperience, MyQuestion, QuestionType } from '@/models';
import { Box, Chip, ChipWrap, Field, Hint, LinkText, RadioRow, Sheet, WIRE, WireButton } from '@/ui/wire';

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = { try_next: '해볼 것', imagine: '상상해보기', write_more: '더 적어보기' };

// 카드 상세로 (EXP-02). 질문에서 왔으면 ?fromQuestion= — 카드 상세가 그 질문을 읽어 "내 질문과 이어져요" 배너 (ROUTING 4.6)
export function openCardFromQuestion(cardId: string, questionId: string | null) {
  router.push({ pathname: '/card/[id]', params: { id: cardId, ...(questionId ? { fromQuestion: questionId } : {}) } } as unknown as Href);
}

// 관련 경험 한 장 (EXP-01-④·01d-③): 제목·기간·역할·인증 여부·한 줄 인용 + 상세보기. 관련 이유 한 줄은 안 보임 (12/10)
export function RelatedCardBox({ card, questionId }: { card: Card; questionId: string | null }) {
  const open = () => openCardFromQuestion(card.id, questionId);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${card.activityName ?? '경험'} 상세보기`} onPress={open} style={{ borderWidth: 1, borderColor: WIRE.ink }}>
      <View style={{ padding: 12, gap: 6 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: WIRE.ink }}>{card.activityName ?? '(이름 가림)'}</Text>
        <Text style={{ fontSize: 13, color: WIRE.sub }}>{cardMetaLine(card)}</Text>
        {card.oneLiner ? <Text style={{ fontSize: 15, color: WIRE.ink }}>{card.oneLiner}</Text> : null}
      </View>
      <View style={{ backgroundColor: WIRE.soft, padding: 12 }}>
        <Text style={{ color: WIRE.ink }}>상세보기</Text>
      </View>
    </Pressable>
  );
}

// 관련 경험 없음 (EXP-01c): 담아두기 = 담기 + 관련 경험 생기면 알림. 이미 담았으면 묻지 않고 안내만
export function NoRelated({ question }: { question: MyQuestion }) {
  const update = useUpdateQuestion();
  const notifying = question.saved && question.notifyOnRelated;
  const err = update.error;
  return (
    <Box soft>
      <Text style={{ fontSize: 17, fontWeight: '700', color: WIRE.ink }}>아직 이 질문에 답한 경험이 없어요</Text>
      <Text style={{ color: WIRE.sub }}>질문을 담아두면, 같은 경험을 공개한 사람이 생길 때 알려드릴게요.</Text>
      {notifying ? (
        <Hint>관련 경험이 생기면 알려드려요</Hint>
      ) : (
        <View style={{ flexDirection: 'row' }}>
          <WireButton
            title={update.isPending ? '담는 중…' : '☆ 담아두기'}
            disabled={update.isPending}
            onPress={() => update.mutate({ id: question.id, patch: { saved: true, notifyOnRelated: true } })}
          />
        </View>
      )}
      {isAppError(err) ? <Hint>{err.code === 'QUESTION_SAVE_LIMIT' ? `${QUESTION_SAVE_MAX}개까지 담을 수 있어요. 담은 질문을 정리해 주세요` : `담지 못했어요 (${err.code})`}</Hint> : null}
      {/* TODO(서버·기획): "비슷한 질문 보기"(조건을 넓혀 다른 질문 3개) — 서버 API 없음 */}
      <View style={{ flexDirection: 'row' }}>
        <WireButton title="비슷한 질문 보기 (준비 중)" kind="secondary" disabled onPress={() => {}} />
      </View>
    </Box>
  );
}

// 내 경험 고르기 (EXP-01e·EXP-01b-2 "다른 기록 찾기" 같은 시트): 검색 · 유형 필터(단일) · 최근 순 · 지금 고른 것 ✓
export function ExperiencePickerSheet({
  visible,
  onClose,
  experiences,
  currentId,
  onPick,
  hasMore,
  onMore,
}: {
  visible: boolean;
  onClose: () => void;
  experiences: MyExperience[];
  currentId: string | null;
  onPick: (e: MyExperience) => void;
  hasMore: boolean;
  onMore: () => void;
}) {
  const [q, setQ] = useState('');
  const [type, setType] = useState<string | null>(null);
  const types = [...new Set(experiences.map((e) => e.type).filter((t): t is string => !!t))];
  const shown = experiences.filter((e) => (!type || e.type === type) && (!q.trim() || `${e.activityName} ${e.role}`.includes(q.trim())));
  return (
    <Sheet visible={visible} onClose={onClose} title="내 경험 고르기">
      <Field value={q} onChangeText={setQ} placeholder="⌕ 기록 이름·활동으로 찾기" />
      <ChipWrap>
        <Chip label={`전체 ${experiences.length}`} selected={type === null} onPress={() => setType(null)} />
        {types.map((t) => (
          <Chip key={t} label={t} selected={type === t} onPress={() => setType(type === t ? null : t)} />
        ))}
      </ChipWrap>
      <Text style={{ fontSize: 13, color: WIRE.sub }}>최근 기록 순</Text>
      {shown.map((e) => (
        <Pressable
          key={e.id}
          accessibilityRole="button"
          accessibilityLabel={e.activityName}
          onPress={() => onPick(e)}
          style={{ padding: 12, borderRadius: 8, backgroundColor: e.id === currentId ? WIRE.soft : WIRE.white, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: WIRE.ink }}>{e.activityName}</Text>
            <Text style={{ fontSize: 13, color: WIRE.sub }}>{[periodOf(e), e.genre].filter(Boolean).join(' · ')}</Text>
          </View>
          {e.id === currentId ? <Text style={{ fontSize: 18 }}>✓</Text> : null}
        </Pressable>
      ))}
      {!shown.length ? <Hint>맞는 기록이 없어요</Hint> : null}
      {hasMore ? <LinkText title="더 불러오기" onPress={onMore} /> : null}
    </Sheet>
  );
}

export function periodOf(e: Pick<MyExperience, 'periodStart' | 'periodEnd'>): string {
  const s = e.periodStart.replace('-', '.');
  if (!e.periodEnd) return `${s}~`;
  if (e.periodEnd === e.periodStart) return s;
  return e.periodEnd.slice(0, 4) === e.periodStart.slice(0, 4) ? `${s}~${e.periodEnd.slice(5)}` : `${s}~${e.periodEnd.replace('-', '.')}`;
}

// EXP-01b·01b-2 "이미 해봤어요" 두 단계 시트. 연결하면 질문에 해봤어요 ✓ (linked_experience_id)
// 답(선택)은 DB 에 해볼 것용 답 칸이 없어 memo 에 "[해봤어요] " 줄로 넣음 — 임시, 명세_차이 B-08 (memo.ts)
export function AlreadyDoneSheet({
  question,
  experiences,
  onClose,
  onNewRecord,
  onMoreRecords,
}: {
  question: MyQuestion | null;
  experiences: MyExperience[];
  onClose: () => void;
  onNewRecord: (q: MyQuestion) => void;
  onMoreRecords: () => void;
}) {
  const [stage, setStage] = useState<'how' | 'pick'>('how');
  const [how, setHow] = useState<'link' | 'new' | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const update = useUpdateQuestion();
  if (!question) return null;
  const recommended = recommendRecords(experiences, question);
  const chosen = pickedId ?? recommended[0]?.id ?? null;
  const close = () => {
    setStage('how');
    setHow(null);
    setPickedId(null);
    setAnswer('');
    update.reset();
    onClose();
  };
  if (stage === 'how') {
    return (
      <Sheet visible onClose={close} title="이미 해봤나요?">
        <Text style={{ color: WIRE.sub }}>&apos;{question.text}&apos;</Text>
        <RadioRow title="내 기록과 연결하기" sub="이미 기록해둔 경험에 이 질문을 이어요" selected={how === 'link'} onPress={() => setHow('link')} />
        <RadioRow title="새 기록 남기기" sub="해본 적은 있는데 기록해둔 게 없다면 지금 적어요" selected={how === 'new'} onPress={() => setHow('new')} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <WireButton title="취소" kind="secondary" onPress={close} />
          <WireButton
            title="다음"
            disabled={!how}
            onPress={() => {
              if (how === 'new') {
                close();
                onNewRecord(question);
              } else setStage('pick');
            }}
          />
        </View>
      </Sheet>
    );
  }
  return (
    <Sheet visible onClose={close} title="어떤 기록과 이을까요?">
      <Text style={{ color: WIRE.sub }}>&apos;{question.text}&apos;</Text>
      <Box>
        <Text style={{ fontWeight: '600', color: WIRE.ink }}>추천 기록</Text>
        {recommended.length ? null : <Hint>추천할 기록이 없어요 — 다른 기록 찾기로 골라 주세요</Hint>}
        {[...recommended, ...experiences.filter((e) => e.id === pickedId && !recommended.some((r) => r.id === e.id))].map((e) => (
          <RadioRow key={e.id} title={`${e.activityName} · ${e.role}${e.id === chosen ? ' ✓' : ''}`} sub={[periodOf(e), e.genre].join(' · ')} selected={e.id === chosen} onPress={() => setPickedId(e.id)} />
        ))}
        <LinkText title="다른 기록 찾기" onPress={onMoreRecords} />
      </Box>
      <Text style={{ fontWeight: '600', color: WIRE.ink }}>{question.text} (선택)</Text>
      <Field value={answer} onChangeText={setAnswer} maxLength={QUESTION_DONE_ANSWER_MAX} placeholder="예) 처음부터 총괄을 맡았다면 파트별 일정부터 한곳에 모았을 거예요" multiline />
      {isAppError(update.error) ? <Hint>연결하지 못했어요 ({update.error.code})</Hint> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <WireButton title="이전" kind="secondary" onPress={() => setStage('how')} />
        <WireButton
          title={update.isPending ? '연결 중…' : '연결하기'}
          disabled={!chosen || update.isPending}
          onPress={() =>
            chosen &&
            update.mutate(
              { id: question.id, patch: { linkedExperienceId: chosen, ...doneAnswerPatch(question, answer) } },
              { onSuccess: close },
            )
          }
        />
      </View>
    </Sheet>
  );
}

// 추천 기록 최대 3개 (EXP-01b-2-①): 질문이 나온 기록은 빼고, 같은 분야 먼저 → 최근 순
// TODO(서버): 프로토타입은 "관련 높은 기록" — 서버 API 가 없어 앱이 분야·최근으로만 고름
export function recommendRecords(experiences: MyExperience[], question: MyQuestion): MyExperience[] {
  const source = experiences.find((e) => e.id === question.experienceId);
  const others = experiences.filter((e) => e.id !== question.experienceId);
  const same = others.filter((e) => source && e.genre === source.genre);
  const rest = others.filter((e) => !same.includes(e));
  return [...same, ...rest].slice(0, 3);
}

// 관련 경험 불러오는 중·에러 (12/27): 기다리면 "비슷한 경험을 찾고 있어요" → 8초 넘으면 "조금 오래 걸리고 있어요"
// 에러(시간 초과·NETWORK 등)는 빈 결과(EXP-01c)가 아니라 에러 + 다시 시도 — 둘을 헷갈리면 안 됨
export function RelatedLoadState({ pending, error, onRetry }: { pending: boolean; error: unknown; onRetry: () => void }) {
  const slow = useSlow(pending, RELATED_SLOW_NOTICE_MS);
  if (pending) return <Text style={{ color: WIRE.sub }}>{slow ? '조금 오래 걸리고 있어요…' : '비슷한 경험을 찾고 있어요…'}</Text>;
  if (!error) return null;
  const timeout = isAppError(error) && error.details.timeout === true;
  return (
    <View style={{ gap: 6 }}>
      <Hint>{timeout ? '비슷한 경험을 찾는 데 너무 오래 걸려요' : `비슷한 경험을 못 불러왔어요 (${isAppError(error) ? error.code : String(error)})`}</Hint>
      <View style={{ flexDirection: 'row' }}>
        <WireButton title="다시 시도" kind="secondary" onPress={onRetry} />
      </View>
    </View>
  );
}

// active 가 ms 넘게 이어지면 true
function useSlow(active: boolean, ms: number): boolean {
  const [slowKey, setSlowKey] = useState(0);
  const [startKey, setStartKey] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = setTimeout(() => setStartKey((k) => k + 1), 0);
    return () => clearTimeout(start);
  }, [active]);
  useEffect(() => {
    if (!active || !startKey) return;
    const t = setTimeout(() => setSlowKey(startKey), ms);
    return () => clearTimeout(t);
  }, [active, startKey, ms]);
  return active && slowKey === startKey && startKey > 0;
}
