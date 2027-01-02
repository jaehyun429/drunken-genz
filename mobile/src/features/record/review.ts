// 정리 확인(REC-08)·회차(REC-09) 계산 — 순수 함수 (review.test.ts)
import {
  CONDITION_KEYS,
  CONDITION_VALUES,
  EMOTION_CHIPS,
  didChipsFor,
  situationChipsFor,
  type ConditionKey,
} from '@/constants/choices';
import { DID_CHIPS_MAX, EMOTION_CHIPS_MAX } from '@/constants/limits';
import type { ExperienceLog } from '@/models';

import { cleanChips, situationFull, toggleSituation, type RecordFields } from './fields';

export type ReviewGroupKey = 'did' | ConditionKey | 'situation' | 'emotion';
export type ReviewChip = { label: string; selected: boolean };
export type ReviewGroup = { key: ReviewGroupKey; title: string; chips: ReviewChip[] };

const CONDITION_TITLE: Record<ConditionKey, string> = { scale: '조건 · 규모', method: '조건 · 방식', my_role: '조건 · 내 역할', autonomy: '조건 · 자율성' };

// 묶음의 칩을 목록 순서 그대로, 고른 것은 켜진 채 — 눌러도 자리가 안 바뀜 (REC-08-①). 목록 밖 칩(직접 입력)은 맨 앞
function group(key: ReviewGroupKey, title: string, options: readonly string[], selected: string[]): ReviewGroup {
  const sel = cleanChips(selected);
  const extra = sel.filter((c) => !options.includes(c));
  return { key, title, chips: [...extra.map((label) => ({ label, selected: true })), ...options.map((label) => ({ label, selected: sel.includes(label) }))] };
}

export function reviewGroups(f: RecordFields): ReviewGroup[] {
  return [
    group('did', '한 일', didChipsFor(f.genre), [...f.didChips, ...f.customChips]),
    ...CONDITION_KEYS.map((k) => group(k, CONDITION_TITLE[k], CONDITION_VALUES[k], f.conditions[k] ?? [])),
    group('situation', '상황', situationChipsFor(f.genre), f.situationChips),
    group('emotion', '감정', EMOTION_CHIPS, f.emotionChips),
  ];
}

// 칩 하나 누르기. 개수 제한 넘으면 그대로 두고 false (화면이 안내)
export function toggleReviewChip(f: RecordFields, key: ReviewGroupKey, chip: string): { fields: RecordFields; ok: boolean } {
  const flip = (list: string[], max: number): string[] | null => {
    if (list.includes(chip)) return list.filter((c) => c !== chip);
    return list.length >= max ? null : [...list, chip];
  };
  if (key === 'did') {
    const isListed = didChipsFor(f.genre).includes(chip);
    const total = cleanChips(f.didChips).length + cleanChips(f.customChips).filter((c) => !f.didChips.includes(c)).length;
    const on = f.didChips.includes(chip) || f.customChips.includes(chip);
    if (on) return { ok: true, fields: { ...f, didChips: f.didChips.filter((c) => c !== chip), customChips: f.customChips.filter((c) => c !== chip) } };
    if (total >= DID_CHIPS_MAX) return { ok: false, fields: f };
    return { ok: true, fields: isListed ? { ...f, didChips: [...f.didChips, chip] } : { ...f, customChips: [...f.customChips, chip] } };
  }
  if (key === 'situation') {
    if (situationFull(f.situationChips, chip)) return { ok: false, fields: f };
    return { ok: true, fields: { ...f, situationChips: toggleSituation(f.situationChips, chip) } };
  }
  if (key === 'emotion') {
    const next = flip(f.emotionChips, EMOTION_CHIPS_MAX);
    return next ? { ok: true, fields: { ...f, emotionChips: next } } : { ok: false, fields: f };
  }
  const cur = f.conditions[key] ?? [];
  const next = cur.includes(chip) ? cur.filter((c) => c !== chip) : [...cur, chip];
  return { ok: true, fields: { ...f, conditions: { ...f.conditions, [key]: next } } };
}

// 고른 칩이 바뀌었는지 (맞아요 때 저장할지)
export function chipsChanged(a: RecordFields, b: RecordFields): boolean {
  const pick = (f: RecordFields) => JSON.stringify([cleanChips(f.didChips).sort(), cleanChips(f.customChips).sort(), f.conditions, cleanChips(f.situationChips).sort(), cleanChips(f.emotionChips).sort()]);
  return pick(a) !== pick(b);
}

// 회차 제목 "N주차 · MM/DD" (REC-09-②). N = 첫 회차가 있는 주를 1주차로 (TODO(기획): 활동 시작달 기준으로 셀지)
export function logTitle(log: ExperienceLog, logs: ExperienceLog[]): string {
  const first = logs.map((l) => l.logDate).sort()[0] ?? log.logDate;
  const days = Math.floor((Date.parse(log.logDate) - Date.parse(first)) / 86_400_000);
  return `${Math.floor(days / 7) + 1}주차 · ${log.logDate.slice(5, 7)}/${log.logDate.slice(8, 10)}`;
}

// 오늘 날짜 "YYYY-MM-DD" (폰 시간 기준, CLAUDE.md 10장 주 계산과 같게)
export function todayString(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
