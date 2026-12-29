// 카드 Q&A 순수 함수 (QA-01·04) — 테스트 format.test.ts
import { QA_RELATIVE_DAYS } from '@/constants/limits';
import type { Card, CardQa } from '@/models';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

// 작성일 (QA-01-①): 7일 안은 '방금·N분 전·N시간 전·N일 전', 그 뒤는 '2026.11.24' (한국 날짜)
export function qaDate(iso: string, now: number): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const min = Math.floor((now - t) / 60_000);
  if (min < 1) return '방금';
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  const days = Math.floor(min / (60 * 24));
  if (days < QA_RELATIVE_DAYS) return `${days}일 전`;
  const k = new Date(t + KST_OFFSET_MS);
  return `${k.getUTCFullYear()}.${String(k.getUTCMonth() + 1).padStart(2, '0')}.${String(k.getUTCDate()).padStart(2, '0')}`;
}

// 익명 질문자 임시 그림 (명세_차이 B-20): 닉네임은 사람마다 고정(서버) → 닉네임으로 고른 색 + 동물 첫 글자도 고정
// TODO(디자인): 그림 세트. 400가지 닉네임이라 두 사람이 같을 수 있음
const AVATAR_COLORS = ['#E9ADA6', '#F6D58F', '#CABBA9', '#A9C7E9', '#B5D6B2', '#D3B8E6', '#F2C4A0', '#BFD8D2'] as const;
export function avatarFor(nickname: string): { letter: string; color: string } {
  let h = 0;
  for (const ch of nickname) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  const animal = nickname.split(' ').pop() ?? nickname;
  return { letter: [...animal][0] ?? '?', color: AVATAR_COLORS[h % AVATAR_COLORS.length] };
}

// '비슷한 경험 보기 ›' (QA-01-②) 임시 목적지: 찾아보기에 공식 활동 이름, 없으면 분야. TODO(기획) — 카드에 활동 id 가 생기면 /activity/[id] (B-21)
export function similarSearchTerm(card: Pick<Card, 'official' | 'genre' | 'activityName'>): string | null {
  return card.official?.name ?? card.genre ?? null;
}

export type QaMenuItem = 'edit' | 'delete' | 'reportQuestion' | 'reportAnswer' | 'editAnswer' | 'deleteAnswer';

// ⋯ 메뉴 (QA-01-⑥·QA-04-⑥·04b). 내 글은 신고 대신 수정·삭제, 내 질문은 답변이 달리면 수정·삭제 없음
export function qaMenu(qa: Pick<CardQa, 'isMine' | 'answer' | 'answerHidden'>, part: 'question' | 'answer', ownerView: boolean): QaMenuItem[] {
  if (part === 'question') {
    if (qa.isMine) return qa.answer === null ? ['edit', 'delete'] : [];
    return ['reportQuestion'];
  }
  if (qa.answer === null) return [];
  return ownerView ? ['editAnswer', 'deleteAnswer'] : qa.answerHidden ? [] : ['reportAnswer'];
}
