// 홈 (HOME-01, N6) — 이번 주 기록 체크·미뤄둔 경험에 쓰는 내 데이터 (Supabase 직접)
export type HomeWeekData = {
  // 진행 중 + 이번 주에 만든 경험
  experiences: { id: string; activityName: string; status: string; createdAt: string }[];
  // 이번 주 회차 기록
  logs: { experienceId: string; logDate: string }[];
};
