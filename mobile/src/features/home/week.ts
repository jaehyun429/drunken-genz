// 홈 이번 주 계산 (HOME-01, N6). 순수 함수 — 테스트 week.test.ts
// "이번 주"는 한국 시간(Asia/Seoul) 기준 — 서버 리마인드("그 주에 회차 있으면 안 보냄", REMINDER_WEEK_START)와 맞추려고
// 주 시작은 월요일 TODO(기획) (서버도 임시 월요일)
import type { HomeWeekData } from '@/models';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const WEEK_LABELS = ['월', '화', '수', '목', '금', '토', '일'] as const;

const ymd = (kstShifted: Date) => kstShifted.toISOString().slice(0, 10);

// 어떤 순간의 한국 날짜 'YYYY-MM-DD'
export function kstDate(at: string | number): string {
  return ymd(new Date(new Date(at).getTime() + KST_OFFSET_MS));
}

export type KstWeek = { since: string; sinceDate: string; days: string[]; today: string };

// 이번 주 (월~일). since = 월요일 0시(한국)의 UTC 시각 ISO
export function kstWeek(now: number): KstWeek {
  const k = new Date(now + KST_OFFSET_MS);
  const back = (k.getUTCDay() + 6) % 7; // 월=0 … 일=6
  const mondayKst = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() - back);
  const days = Array.from({ length: 7 }, (_, i) => ymd(new Date(mondayKst + i * DAY_MS)));
  return { since: new Date(mondayKst - KST_OFFSET_MS).toISOString(), sinceDate: days[0], days, today: ymd(k) };
}

// 요일별로 기록했는지 (새 기록 저장한 날 + 회차 기록 날짜)
export function recordedDays(week: KstWeek, data: HomeWeekData): boolean[] {
  const marked = new Set([...data.experiences.map((e) => kstDate(e.createdAt)), ...data.logs.map((l) => l.logDate)]);
  return week.days.map((d) => marked.has(d));
}

// 미뤄둔 경험 중 "이번 주 안 쓴 진행 중 활동" — 이번 주 회차가 없고, 이번 주에 처음 쓴 것도 아님
export function deferredActivities(week: KstWeek, data: HomeWeekData): { id: string; activityName: string }[] {
  const logged = new Set(data.logs.filter((l) => l.logDate >= week.sinceDate).map((l) => l.experienceId));
  return data.experiences
    .filter((e) => e.status === 'in_progress' && !logged.has(e.id) && Date.parse(e.createdAt) < Date.parse(week.since))
    .map((e) => ({ id: e.id, activityName: e.activityName }));
}
