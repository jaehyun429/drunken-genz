// mock 카드 '도움이 됐어요' = 담기 (POL-36). 서버가 생기기 전 화면 확인용 — 메모리에만
import { HELPFUL_CHIPS, HELPFUL_OTHER, REACTION_HELPFUL } from '@/constants/choices';
import { HELPED_PAGE_SIZE, HELPFUL_TEXT_MAX, REACH_FREQUENT_MIN, REACH_PAGE_SIZE } from '@/constants/limits';
import type { CardHelpReason, Page, ReachReason } from '@/models';
import type { components } from '@server-api';

import { AppError } from '../AppError';
import { toCard } from '../mappers';
import type { CardHelpRepo } from '../repositories';

import { mockDelay } from './config';

type Detail = components['schemas']['CardDetail'];
const notFound = () => new AppError('NOT_FOUND', 'mock', { status: 404 });
const validation = (field: string) => new AppError('VALIDATION_FAILED', 'mock', { status: 400, details: { field } });

// 내 카드에 남겨진 이유 (최근 순)
const MINE = { 'exp-1': { name: '동아리 홍보', helped: 5, questions: 1 }, 'exp-2': { name: '과제전 시상식 준비', helped: 4, questions: 3 } } as const;
const REASONS: ReachReason[] = (
  [
    ['exp-1', HELPFUL_CHIPS[1], null, '2027-01-01T11:00:00Z'],
    ['exp-2', HELPFUL_OTHER, '연락이 끊겼을 때 다른 경로를 찾은 순서가 도움이 됐어요', '2026-12-31T09:00:00Z'],
    ['exp-1', HELPFUL_CHIPS[1], null, '2026-12-28T02:00:00Z'],
    ['exp-1', HELPFUL_CHIPS[0], null, '2026-12-20T02:00:00Z'],
  ] as const
).map(([id, chip, text, createdAt], i) => ({ id: `reason-${i + 1}`, experienceId: id, activityName: MINE[id].name, chip, text, createdAt }));

// 쪽 나누기: cursor 는 다음 자리 번호
function pageOf<T>(all: T[], cursor: string | undefined, size: number): Page<T> {
  const from = Number(cursor ?? 0);
  return { items: all.slice(from, from + size), nextCursor: from + size < all.length ? String(from + size) : null };
}

export function createMockCardHelp(details: Record<string, Detail>, blocked: Set<string>) {
  const helped = new Map<string, { at: string; reason: CardHelpReason | null }>();
  // 남의 공개 카드만. 내 카드는 서버도 막음 (cards/service.py react)
  const othersCard = (id: string) => {
    const d = details[id];
    if (!d || blocked.has(id)) throw notFound();
    if (d.card.is_mine) throw validation('experience_id');
    return d;
  };

  const repo: CardHelpRepo = {
    ready: true,
    async mark(experienceId) {
      await mockDelay();
      const d = othersCard(experienceId);
      Object.assign(d, { my_reaction: REACTION_HELPFUL, my_reaction_note: null });
      // 다시 보내도 그대로 (처음 담은 때·이유를 지키기)
      if (!helped.has(experienceId)) helped.set(experienceId, { at: new Date().toISOString(), reason: null });
    },
    async cancel(experienceId) {
      await mockDelay();
      const d = othersCard(experienceId);
      if (d.my_reaction === REACTION_HELPFUL) Object.assign(d, { my_reaction: null, my_reaction_note: null });
      helped.delete(experienceId);
    },
    async reason(experienceId) {
      await mockDelay();
      return helped.get(experienceId)?.reason ?? null;
    },
    async setReason(experienceId, { chip, text }) {
      await mockDelay();
      othersCard(experienceId);
      const h = helped.get(experienceId);
      if (!h) throw validation('experience_id');
      if (!(HELPFUL_CHIPS as readonly string[]).includes(chip)) throw validation('chip');
      if (chip === HELPFUL_OTHER && (!text?.trim() || [...text.trim()].length > HELPFUL_TEXT_MAX)) throw validation('text');
      if (h.reason) throw new AppError('HELPFUL_ALREADY_SENT', 'mock', { status: 409 });
      h.reason = { chip, text: chip === HELPFUL_OTHER ? text!.trim() : null };
    },
    async list({ cursor } = {}) {
      await mockDelay();
      // 최근에 누른 순. 비공개로 바뀌었거나 차단한 카드는 빠짐
      const all = [...helped]
        .filter(([id]) => details[id] && !blocked.has(id))
        .reverse()
        .map(([id, h]) => ({ card: toCard(details[id].card), helpedAt: h.at, reason: h.reason }));
      return pageOf(all, cursor, HELPED_PAGE_SIZE);
    },
    async reach({ experienceId, cursor } = {}) {
      await mockDelay();
      const cards = Object.entries(MINE).filter(([id]) => !experienceId || id === experienceId);
      if (!cards.length) throw notFound(); // 남의 카드·없는 카드
      const reasons = REASONS.filter((r) => !experienceId || r.experienceId === experienceId);
      const count = (chip: string) => reasons.filter((r) => r.chip === chip).length;
      return {
        helpedCount: cards.reduce((n, [, c]) => n + c.helped, 0),
        questionCount: cards.reduce((n, [, c]) => n + c.questions, 0),
        reasons: pageOf(reasons, cursor, REACH_PAGE_SIZE),
        // '기타'는 글이 제각각이라 안 셈
        frequent: reasons.length >= REACH_FREQUENT_MIN ? HELPFUL_CHIPS.filter((c) => c !== HELPFUL_OTHER && count(c) > 1) : [],
      };
    },
  };
  // '관련성이 부족해요'로 바꾸면 담기·이유도 같이 지워짐 (서버도 같아야 함 — 팀_질문 R-08)
  return { repo, clear: (experienceId: string) => helped.delete(experienceId) };
}
