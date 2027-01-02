// 카드 Q&A 순수 함수 (QA-01·04) — 테스트 format.test.ts
import { HELPFUL_OTHER, REPORT_OTHER } from '@/constants/choices';
import { HELPFUL_TEXT_MAX, QA_RELATIVE_DAYS, REPORT_NOTE_MAX } from '@/constants/limits';
import type { Card, CardQa, ReportTarget } from '@/models';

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

// 질문·답변 글자 수 문제 (QA-02-② 10~500 · QA-04a-② 1~500). 한글·이모지도 한 글자
export function lengthProblem(text: string, min: number, max: number): string | null {
  const n = [...text.trim()].length;
  if (n < min) return min > 1 ? `${min}자 이상 적어 주세요` : '내용을 적어 주세요';
  if (n > max) return `${max}자까지 적을 수 있어요`;
  return null;
}

// 쓰기 에러 → 화면 글 (QA-02-④ 한도, 질문 받기 꺼짐, 글쓰기 제한 4.1.6, 답변 뒤 수정). 모르는 건 null → 공통 문구
export function qaWriteErrorText(e: { code: string; details?: Record<string, unknown> } | null | undefined, kind: 'ask' | 'edit' | 'answer'): string | null {
  if (!e) return null;
  switch (e.code) {
    case 'QA_DAILY_LIMIT':
      return `오늘은 질문을 ${String(e.details?.limit ?? 5)}개까지 남길 수 있어요. 내일 다시 남겨 주세요`;
    case 'QA_PER_CARD_LIMIT':
      return `이 카드에는 질문을 ${String(e.details?.limit ?? 3)}개까지 남길 수 있어요`;
    case 'WRITE_RESTRICTED': {
      const until = typeof e.details?.until === 'string' ? Date.parse(e.details.until) : NaN;
      if (Number.isNaN(until)) return '지금은 질문과 답변을 남길 수 없어요';
      const k = new Date(until + 9 * 60 * 60 * 1000);
      return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일까지 질문과 답변을 남길 수 없어요`;
    }
    case 'FORBIDDEN':
      return kind === 'ask' ? '작성자가 질문을 받지 않아요' : kind === 'edit' ? '답변이 달려서 질문을 수정하거나 지울 수 없어요' : null;
    case 'NOT_FOUND':
      return '지금은 볼 수 없는 카드예요';
    case 'VALIDATION_FAILED':
      return e.details?.pii ? '연락처·SNS ID 는 적을 수 없어요' : null;
    default:
      return null;
  }
}

// 도움이 된 이유 (QA-03-②): 하나 골라야 하고 '기타'만 글 필수
export function helpfulProblem(chip: string | null, text: string): string | null {
  if (!chip) return '도움이 된 점을 하나 골라 주세요';
  if (chip !== HELPFUL_OTHER) return null;
  const n = [...text.trim()].length;
  if (!n) return '어떤 점이 도움이 됐는지 적어 주세요';
  if (n > HELPFUL_TEXT_MAX) return `${HELPFUL_TEXT_MAX}자까지 적을 수 있어요`;
  return null;
}

// 신고 (QA-05-①): 사유 하나 필수, '기타'만 글 필수
const HIDDEN_THEN_REVIEW = '바로 내 화면에서 숨겨지고, 운영자가 검토한 뒤 삭제하거나 다시 보여요. 누가 신고했는지는 알리지 않아요';
// 대상별 신고 문구 (QA-05). TODO(기획): 카드·작성자·AI 질문 문구, AI 질문에도 같은 사유 4개를 쓸지
export const REPORT_TEXT: Record<ReportTarget, { ask: string; after: string; canBlock: boolean; notReady: string }> = {
  qa_question: { ask: '이 질문을 신고하는 이유를 골라 주세요', after: `신고한 글은 ${HIDDEN_THEN_REVIEW}`, canBlock: true, notReady: '질문 신고는 준비 중이에요' },
  qa_answer: { ask: '이 작성자 답변을 신고하는 이유를 골라 주세요', after: `신고한 글은 ${HIDDEN_THEN_REVIEW}`, canBlock: true, notReady: '답변 신고는 준비 중이에요' },
  card: { ask: '이 경험을 신고하는 이유를 골라 주세요', after: `신고한 경험은 ${HIDDEN_THEN_REVIEW}`, canBlock: true, notReady: '경험 신고는 준비 중이에요' },
  user: { ask: '이 작성자를 신고하는 이유를 골라 주세요', after: '운영자가 검토해요. 누가 신고했는지는 알리지 않아요', canBlock: true, notReady: '작성자 신고는 준비 중이에요' },
  ai_question: { ask: 'AI 가 만든 이 질문을 신고하는 이유를 골라 주세요', after: '운영자가 확인하고 질문을 고치는 데 써요', canBlock: false, notReady: 'AI 질문 신고는 준비 중이에요' },
};

export function reportProblem(reason: string | null, note: string): string | null {
  if (!reason) return '신고 사유를 하나 골라 주세요';
  if (reason !== REPORT_OTHER) return null;
  const n = [...note.trim()].length;
  if (!n) return '신고 사유를 적어 주세요';
  if (n > REPORT_NOTE_MAX) return `${REPORT_NOTE_MAX}자까지 적을 수 있어요`;
  return null;
}
