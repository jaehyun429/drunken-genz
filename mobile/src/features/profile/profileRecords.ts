// 내 프로필에 보이는 기록·Q&A 고르기 (PRF-01, 확정표 26.1) — 순수 함수, 테스트 profileRecords.test.ts
// '프로필 공개'로 한 기록만. 익명으로 공개한 기록과 거기 달린 Q&A 는 절대 안 섞는다 (프로필과 이어지면 누군지 드러남)
import type { CardQa, MyExperienceBrief } from '@/models';

export const profileRecords = (all: readonly MyExperienceBrief[]) => all.filter((e) => e.visibility === 'profile');

export type ProfileQa = { id: string; experienceId: string; activityName: string; question: string; answer: string | null };

// 최신 질문 먼저
export function profileQaRows(records: readonly MyExperienceBrief[], qaOf: (experienceId: string) => readonly CardQa[] | undefined): ProfileQa[] {
  return profileRecords(records)
    .flatMap((e) => (qaOf(e.id) ?? []).map((q) => ({ at: q.createdAt, row: { id: q.id, experienceId: e.id, activityName: e.activityName, question: q.question, answer: q.answer } })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((x) => x.row);
}
