// 리마인드 요일·시각 (REC-07a-④·REC-09-④). 순수 함수만 — 테스트 reminder.test.ts
// 시간은 한국 시간 고정 (서버 reminder_due 가 KST 로 비교, CLAUDE.md 11장). 폰 시간대와 상관없이 KST 로 계산
import type { Reminder } from '@/models';

// 0=일 … 6=토 (DB·서버와 같음)
export const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'] as const;
// 보여주는 순서는 월요일부터. TODO(기획): 주 시작 요일 (서버 REMINDER_WEEK_START 도 임시 월요일)
export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

const KST_OFFSET_MS = 9 * 60 * 60 * 1000; // 한국은 서머타임 없음
const pad = (n: number) => String(n).padStart(2, '0');

// 어떤 순간의 한국 요일·시각
export function kstDayTime(at: string | number | Date): { day: number; time: string } {
  const d = new Date(new Date(at).getTime() + KST_OFFSET_MS);
  return { day: d.getUTCDay(), time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` };
}

// 기본값: 그 활동을 처음 기록한 요일·시각 (REC-09-④). 저장 직후(REC-07a-④)엔 "지금"과 같음
export function defaultReminder(firstRecordedAt: string): Reminder {
  const { day, time } = kstDayTime(firstRecordedAt);
  return { days: [day], time };
}

// "21:00" / "9:05" / "0905" / "905" → "HH:MM", 아니면 null
export function normalizeTime(input: string): string | null {
  const t = input.trim();
  const m = /^(\d{1,2}):?(\d{2})$/.exec(t);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${m[2]}`;
}

export function toggleDay(days: readonly number[], day: number): number[] {
  return days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b);
}

export function reminderProblem(days: readonly number[], time: string): string | null {
  if (!days.length) return '요일을 1개 이상 골라 주세요';
  if (!normalizeTime(time)) return '시간은 21:00 처럼 적어 주세요';
  return null;
}

// "21:00" → "오후 9:00" (시안 NOTI-02). 자정은 오전 12시, 정오는 오후 12시
export function timeLabel(time: string): string {
  const [h, m] = time.split(':');
  const hour = Number(h);
  return `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${m}`;
}

// 알림 설정의 활동별 줄: "월·수 오후 9:00", 안 받으면 "끔"
export function reminderRowLabel(r: Reminder | null | undefined): string {
  if (!r) return '끔';
  const days = DAY_ORDER.filter((d) => r.days.includes(d)).map((d) => DAY_LABELS[d]);
  return `${days.length === 7 ? '매일' : days.join('·')} ${timeLabel(r.time)}`;
}

// "매주 월·수 21:00" (월요일부터)
export function reminderLabel(r: Reminder): string {
  const days = DAY_ORDER.filter((d) => r.days.includes(d)).map((d) => DAY_LABELS[d]);
  const every = days.length === 7 ? '매일' : `매주 ${days.join('·')}`;
  return `${every} ${r.time}`;
}
