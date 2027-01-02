// 공개 미리보기에서 연락처가 걸린 곳 (결정표 6, PUB-02). 서버 pii_warnings 를 화면 줄로 — 순수 함수, piiPlaces.test.ts
// 서버는 칸 이름과 종류만 준다 → 걸린 글은 내 기록에서 찾아 보여줌 (못 찾으면 이름만)
import type { MyExperience, PiiWarning } from '@/models';

// TODO(기획): 문구 임시
export const FIELD_LABEL: Record<string, string> = {
  activity_name: '활동명',
  official_period: '기수',
  role: '역할',
  place: '장소',
  org: '학교·기관',
  one_liner: '한 줄',
  did_notes: '한 일 보강',
  situation_notes: '상황 보강',
};
const PATTERN_LABEL: Record<string, string> = { phone: '전화번호', email: '이메일', sns: 'SNS 아이디' };

export type PiiPlace = { key: string; place: string; kinds: string[]; text: string | null };
type Source = Pick<MyExperience, 'activityName' | 'role' | 'place' | 'oneLiner' | 'didNotes' | 'situationNotes'>;

function textOf(w: PiiWarning, e: Source | undefined): string | null {
  if (!e) return null;
  switch (w.field) {
    case 'activity_name':
      return e.activityName;
    case 'role':
      return e.role;
    case 'place':
      return e.place;
    case 'one_liner':
      return e.oneLiner;
    case 'did_notes':
      return w.chip ? (e.didNotes[w.chip] ?? null) : null;
    case 'situation_notes':
      return w.chip ? (e.situationNotes[w.chip] ?? null) : null;
    default:
      return null;
  }
}

// 같은 곳에 여러 개 걸리면 한 줄로 묶음
export function piiPlaces(warnings: PiiWarning[], e?: Source): PiiPlace[] {
  const out = new Map<string, PiiPlace>();
  for (const w of warnings) {
    const key = `${w.field}|${w.chip ?? ''}`;
    const kind = PATTERN_LABEL[w.pattern] ?? '연락처';
    const found = out.get(key);
    if (found) {
      if (!found.kinds.includes(kind)) found.kinds.push(kind);
      continue;
    }
    const label = FIELD_LABEL[w.field] ?? w.field;
    out.set(key, { key, place: w.chip ? `${label} (${w.chip})` : label, kinds: [kind], text: textOf(w, e)?.trim() || null });
  }
  return [...out.values()];
}
