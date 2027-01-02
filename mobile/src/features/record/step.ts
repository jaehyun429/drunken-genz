// 기록 단계 화면의 순수 규칙 (12/29 로직·모양 분리 — 예전 screens/RecordStubs.tsx 안에 있던 것). 테스트 step.test.ts
import type { Href } from 'expo-router';

import type { RecordStep } from './draft';
import type { RecordFields } from './fields';
import type { OfficialPick } from './screens/StepFields';

// 수정 모드에서 버전 확인용으로 draft 에 같이 두는 값 (저장된 경험의 updated_at 글자 그대로)
export const BASE_UPDATED_AT = '__baseUpdatedAt';

export function stepHref(step: RecordStep, editId?: string): Href {
  // 단계 이름이 곧 주소 (/record/{step}). 문자열로 만들어서 Href 로 한 번 바꾼다
  return { pathname: `/record/${step}`, params: editId ? { editId } : {} } as unknown as Href;
}

export const STEP_NAME: Record<RecordStep, string> = {
  activity: '활동',
  genre: '분야',
  role: '역할·기간',
  did: '주로 한 일',
  conditions: '조건',
  feelings: '상황·감정',
  'one-liner': '한 줄',
};

// 단계마다 첫 문제 하나만
export function uniqueSteps<T extends { step: RecordStep }>(problems: T[]): T[] {
  return problems.filter((p, i) => problems.findIndex((q) => q.step === p.step) === i);
}

// 1~3단계: 손대기 전엔 빨간 안내를 안 띄움 (빈 화면부터 "2~40자" 가 보이지 않게)
export function hasTyped(step: RecordStep, f: RecordFields): boolean {
  if (step === 'activity') return !!f.activityName;
  if (step === 'role') return !!(f.role || f.periodStart || f.periodEnd);
  return false;
}

export function readOfficialPick(raw: unknown): OfficialPick | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  return typeof r.name === 'string' ? { name: r.name, genre: typeof r.genre === 'string' ? r.genre : null, type: typeof r.type === 'string' ? r.type : null } : null;
}

// 저장 뒤 정리 확인으로 갈지 (CLAUDE.md 6장: 한 줄이나 보강을 썼으면)
export function wantsSummarize(f: RecordFields): boolean {
  return !!f.oneLiner.trim() || Object.values(f.didNotes).some((n) => n.trim());
}
