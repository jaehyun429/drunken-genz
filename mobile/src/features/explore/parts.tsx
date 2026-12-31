// 탐색 공통 조각 (지은님 프로토타입 EXP-01·01c·01d·01e, 12/27 와이어프레임). 디자인은 P3
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';

import { BottomSheet, ButtonRow, Chip, ChipGroup, ExperienceCard, ListRow, Radio, SearchField, Stack, Surface, TextArea, TextButton, Txt } from '@/components';
import { isAppError } from '@/api';
import { QUESTION_DONE_ANSWER_MAX, QUESTION_SAVE_MAX, RELATED_SLOW_NOTICE_MS } from '@/constants/limits';
import { cardMetaLine } from '@/features/cards/format';
import { doneAnswerPatch } from './memo';
import { useUpdateQuestion } from '@/features/question/hooks';
import type { Card, MyExperience, MyQuestion, QuestionType } from '@/models';

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = { try_next: '해볼 것', imagine: '상상해보기', write_more: '더 적어보기' };

// 카드 상세로 (EXP-02). 질문에서 왔으면 ?fromQuestion= — 카드 상세가 그 질문을 읽어 "내 질문과 이어져요" 배너 (ROUTING 4.6)
export function openCardFromQuestion(cardId: string, questionId: string | null) {
  router.push({ pathname: '/card/[id]', params: { id: cardId, ...(questionId ? { fromQuestion: questionId } : {}) } } as unknown as Href);
}

// 관련 경험 한 장 (EXP-01-④·01d-③): 제목·기간·역할·인증 여부·한 줄 인용. 누르면 카드 상세. 관련 이유 한 줄은 안 보임 (12/10)
export function RelatedCardBox({ card, questionId }: { card: Card; questionId: string | null }) {
  return (
    <ExperienceCard
      title={card.activityName ?? '(이름 가림)'}
      accessibilityLabel={`${card.activityName ?? '경험'} 상세보기`}
      status={cardMetaLine(card)}
      quote={card.oneLiner}
      onPress={() => openCardFromQuestion(card.id, questionId)}
    />
  );
}

// 관련 경험 없음 (EXP-01c): 담아두기 = 담기 + 관련 경험 생기면 알림. 이미 담았으면 묻지 않고 안내만
export function NoRelated({ question }: { question: MyQuestion }) {
  const update = useUpdateQuestion();
  const notifying = question.saved && question.notifyOnRelated;
  const err = update.error;
  return (
    <Surface>
      <Txt variant="heading4B">아직 이 질문에 답한 경험이 없어요</Txt>
      <Txt color="secondary">질문을 담아두면, 같은 경험을 공개한 사람이 생길 때 알려드릴게요.</Txt>
      {notifying ? (
        <Txt variant="detailM" color="secondary">관련 경험이 생기면 알려드려요</Txt>
      ) : (
        <ButtonRow primary={{ label: update.isPending ? '담는 중…' : '담아두기', disabled: update.isPending, onPress: () => update.mutate({ id: question.id, patch: { saved: true, notifyOnRelated: true } }) }} />
      )}
      {isAppError(err) ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{err.code === 'QUESTION_SAVE_LIMIT' ? `${QUESTION_SAVE_MAX}개까지 담을 수 있어요. 담은 질문을 정리해 주세요` : `담지 못했어요 (${err.code})`}</Txt> : null}
      {/* TODO(서버·기획): "비슷한 질문 보기"(조건을 넓혀 다른 질문 3개) — 서버 API 없음 */}
      <ButtonRow secondary={{ label: '비슷한 질문 보기 (준비 중)', disabled: true, onPress: () => {} }} />
    </Surface>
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
    <BottomSheet visible={visible} onClose={onClose} title="내 경험 고르기">
      <SearchField value={q} onChangeText={setQ} placeholder="기록 이름·활동으로 찾기" accessibilityLabel="내 기록 찾기" />
      <ChipGroup>
        <Chip label={`전체 ${experiences.length}`} selected={type === null} onPress={() => setType(null)} />
        {types.map((t) => (
          <Chip key={t} label={t} selected={type === t} onPress={() => setType(type === t ? null : t)} />
        ))}
      </ChipGroup>
      <Txt variant="detailM" color="secondary">최근 기록 순</Txt>
      {shown.map((e) => (
        <ListRow key={e.id} title={e.activityName} accessibilityLabel={e.activityName} detail={[periodOf(e), e.genre].filter(Boolean).join(' · ')} selected={e.id === currentId} onPress={() => onPick(e)} />
      ))}
      {!shown.length ? <Txt variant="detailM" color="secondary">맞는 기록이 없어요</Txt> : null}
      {hasMore ? <TextButton label="더 불러오기" onPress={onMore} /> : null}
    </BottomSheet>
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
      <BottomSheet visible onClose={close} title="이미 해봤나요?">
        <Txt color="secondary">&apos;{question.text}&apos;</Txt>
        <Radio label="내 기록과 연결하기" sub="이미 기록해둔 경험에 이 질문을 이어요" selected={how === 'link'} onPress={() => setHow('link')} />
        <Radio label="새 기록 남기기" sub="해본 적은 있는데 기록해둔 게 없다면 지금 적어요" selected={how === 'new'} onPress={() => setHow('new')} />
        <ButtonRow secondary={{ label: '취소', onPress: close }} primary={{ label: '다음', disabled: !how, onPress: () => {
              if (how === 'new') {
                close();
                onNewRecord(question);
              } else setStage('pick');
            } }} />
      </BottomSheet>
    );
  }
  return (
    <BottomSheet visible onClose={close} title="어떤 기록과 이을까요?">
      <Txt color="secondary">&apos;{question.text}&apos;</Txt>
      <Surface>
        <Txt variant="bodyB">추천 기록</Txt>
        {recommended.length ? null : <Txt variant="detailM" color="secondary">추천할 기록이 없어요 — 다른 기록 찾기로 골라 주세요</Txt>}
        {[...recommended, ...experiences.filter((e) => e.id === pickedId && !recommended.some((r) => r.id === e.id))].map((e) => (
          <Radio label={`${e.activityName} · ${e.role}`} key={e.id} sub={[periodOf(e), e.genre].join(' · ')} selected={e.id === chosen} onPress={() => setPickedId(e.id)} />
        ))}
        <TextButton label="다른 기록 찾기" onPress={onMoreRecords} />
      </Surface>
      <Txt variant="bodyB">{question.text} (선택)</Txt>
      <TextArea value={answer} onChangeText={setAnswer} maxLength={QUESTION_DONE_ANSWER_MAX} accessibilityLabel="해본 이야기 (선택)" placeholder="예) 처음부터 총괄을 맡았다면 파트별 일정부터 한곳에 모았을 거예요" />
      {isAppError(update.error) ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">연결하지 못했어요 ({update.error.code})</Txt> : null}
      <ButtonRow secondary={{ label: '이전', onPress: () => setStage('how') }} primary={{ label: update.isPending ? '연결 중…' : '연결하기', disabled: !chosen || update.isPending, onPress: () =>
            chosen &&
            update.mutate(
              { id: question.id, patch: { linkedExperienceId: chosen, ...doneAnswerPatch(question, answer) } },
              { onSuccess: close },
            ) }} />
    </BottomSheet>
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
  if (pending) return <Txt color="secondary">{slow ? '조금 오래 걸리고 있어요…' : '비슷한 경험을 찾고 있어요…'}</Txt>;
  if (!error) return null;
  const timeout = isAppError(error) && error.details.timeout === true;
  return (
    <Stack gap={2}>
      <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{timeout ? '비슷한 경험을 찾는 데 너무 오래 걸려요' : `비슷한 경험을 못 불러왔어요 (${isAppError(error) ? error.code : String(error)})`}</Txt>
      <ButtonRow secondary={{ label: '다시 시도', onPress: onRetry }} />
    </Stack>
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
