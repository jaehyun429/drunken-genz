// 카드 Q&A 로직 (QA-01 방문자 · QA-04 작성자 보기) — 모양과 분리 (ROADMAP 2.9). view 는 screens/QaSection
// 서버가 정렬해 줌: 나도 궁금해요 많은 순 → 최신, 작성자가 보면 답변 기다리는 질문 먼저 (QA_점검 2장)
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { errorText } from '@/api';
import type { Card, CardQa } from '@/models';
import { confirm } from '@/navigation/confirm';

import { avatarFor, qaDate, qaMenu, similarSearchTerm, type QaMenuItem } from './format';
import { useCurious, useDeleteAnswer, useDeleteQa } from './hooks';

export type QaMenuTarget = { qa: CardQa; part: 'question' | 'answer' };

export function useCardQa(card: Card, list: CardQa[], focusQaId: string | null) {
  const curious = useCurious(card.id);
  const removeQa = useDeleteQa(card.id);
  const removeAnswer = useDeleteAnswer(card.id);
  const [menu, setMenu] = useState<QaMenuTarget | null>(null);
  // "N일 전" 기준 — 화면이 열린 시각 (렌더 중 Date.now() 안 부름)
  const [now] = useState(() => Date.now());
  const ownerView = card.isMine;
  const term = similarSearchTerm(card);

  async function run(item: QaMenuItem, target: QaMenuTarget) {
    setMenu(null);
    const qaId = target.qa.id;
    switch (item) {
      case 'edit':
        router.push({ pathname: '/card/[id]/ask', params: { id: card.id, edit: qaId } } as unknown as Href);
        return;
      case 'delete':
        if (await confirm({ title: '질문을 지울까요?', message: '지우면 되돌릴 수 없어요', ok: '지우기', cancel: '취소' })) removeQa.mutate(qaId);
        return;
      case 'reportQuestion':
      case 'reportAnswer':
        router.push({ pathname: '/report', params: { targetType: item === 'reportQuestion' ? 'qa_question' : 'qa_answer', targetId: qaId, cardId: card.id } } as unknown as Href);
        return;
      case 'editAnswer':
        router.setParams({ answerTo: qaId });
        return;
      case 'deleteAnswer':
        // QA-04c: 질문·나도 궁금해요는 남고 받은 👍·이유는 같이 지워짐 (서버)
        if (await confirm({ title: '답변을 지울까요?', message: "'답변을 기다리고 있어요'로 돌아가고, 받은 '도움이 됐어요'와 이유도 함께 지워져요", ok: '지우기', cancel: '취소' })) removeAnswer.mutate(qaId);
        return;
    }
  }

  const writeError = curious.error ?? removeQa.error ?? removeAnswer.error;
  return {
    ownerView,
    count: list.length,
    // QA-04-①: 작성자에게만 '답변을 기다리는 질문 N개'
    waitingCount: ownerView ? list.filter((q) => q.answer === null && !q.answerHidden).length : 0,
    rows: list.map((q) => ({
      qa: q,
      date: qaDate(q.createdAt, now),
      avatar: avatarFor(q.askerNickname),
      focused: q.id === focusQaId,
      // QA-01-⑤ 내 질문·내 카드는 숫자만 (QA-04-⑤)
      canCurious: !q.isMine && !ownerView,
      // QA-01-③ 👍 는 답변에만, 카드 주인은 못 남김, 답변마다 한 번 (B-19)
      canHelpful: !ownerView && q.answer !== null && !q.iHelpful,
      // QA-04-③ 답변 없는 질문에만 '답변 달기' (작성자). 쓰는 중인 질문은 버튼 대신 강조
      canAnswer: ownerView && q.answer === null && !q.answerHidden && q.id !== focusQaId,
      questionMenu: qaMenu(q, 'question', ownerView),
      answerMenu: qaMenu(q, 'answer', ownerView),
    })),
    startAnswer: (q: CardQa) => router.setParams({ answerTo: q.id }),
    toggleCurious: (q: CardQa) => curious.mutate({ qaId: q.id, on: !q.iCurious }),
    openHelpful: (q: CardQa) => router.push({ pathname: '/card/[id]/qa/[qaId]/helpful', params: { id: card.id, qaId: q.id } } as unknown as Href),
    // TODO(기획): '비슷한 경험 보기' 목적지 임시 (ROUTING EXP-02, B-21)
    showSimilar: term ? () => router.push({ pathname: '/search', params: { q: term } } as unknown as Href) : null,
    menu,
    openMenu: (target: QaMenuTarget) => setMenu(target),
    closeMenu: () => setMenu(null),
    runMenu: (item: QaMenuItem) => menu && void run(item, menu),
    writeError: writeError ? errorText(writeError) : null,
  };
}

export const MENU_LABEL: Record<QaMenuItem, string> = {
  edit: '질문 수정',
  delete: '질문 삭제',
  reportQuestion: '신고하기',
  reportAnswer: '신고하기',
  editAnswer: '답변 수정',
  deleteAnswer: '답변 삭제',
};
