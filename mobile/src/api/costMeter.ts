// 이번 세션 💰 호출 세기 (12/27 하영). __DEV__ 에서만, 개발 패널(SessionPanel)에 "어떤 API 가 몇 번"
// Claude 를 부를 수 있는 요청만 센다 — 서버 코드 기준 (12/27):
//   POST /v1/related (재정렬, 캐시가 없을 때만 실제로 부름) · /v1/questions/regenerate·retry · /v1/analysis · /v1/analysis/criteria/retry (feedback 은 Claude 안 부름, 12/28 서버 확인)
//   기록 저장(Supabase insert → DB 웹훅 → 질문 생성) 은 hooks 쪽에서 'record:create' 로 셈
// 공개(/publish/*)·카드·검색·공식 활동은 Claude 안 부름 → 안 셈
import { useSyncExternalStore } from 'react';

const COSTLY_PATHS = [/\/v1\/related$/, /\/v1\/questions\/regenerate$/, /\/v1\/questions\/retry$/, /\/v1\/analysis$/, /\/v1\/analysis\/criteria\/retry$/];

let counts: Record<string, number> = {};
const listeners = new Set<() => void>();

export function countCost(label: string) {
  if (!__DEV__) return;
  counts = { ...counts, [label]: (counts[label] ?? 0) + 1 };
  listeners.forEach((l) => l());
}

// 서버 요청 주소 → 셀 이름 (안 세면 null)
export function costLabelFor(method: string, url: string): string | null {
  const path = url.replace(/\?.*$/, '');
  return COSTLY_PATHS.some((re) => re.test(path)) ? `${method} ${path.slice(path.indexOf('/v1/'))}` : null;
}

export function useCostCounts(): Record<string, number> {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => counts,
    () => counts,
  );
}

export function resetCostCounts() {
  counts = {};
  listeners.forEach((l) => l());
}
