// Supabase 행 예시 (DB 모양 그대로). satisfies 로 자동 생성 타입과 맞는지 컴파일 때 검사 → 컬럼이 바뀌면 여기서 먼저 깨진다
// id 는 screens.ts MOCK_ID 와 같게. 쓰는 곳: dbMappers.test.ts, P2-T4 보관소 mock
import type { Tables } from '@/types/supabase';

export const myExperienceRow = {
  id: 'exp-1',
  user_id: 'user-me',
  status: 'done',
  activity_name: '동아리 홍보',
  official_activity_id: null,
  official_org_id: null,
  official_period: null,
  show_org: true,
  genre: '디자인·콘텐츠',
  type: '동아리·학회',
  role: '홍보 담당',
  period_start: '2026-03',
  period_end: '2026-06',
  place: null,
  did_chips: ['포스터 제작', '일정 관리'],
  did_notes: { '포스터 제작': '마감이 밀려 범위를 줄였다' },
  custom_chips: [],
  conditions: { size: '2~5명' },
  situation_chips: ['마감이 촉박함'],
  situation_notes: {},
  emotion_chips: ['뿌듯함'],
  one_liner: '작게 끝내는 게 낫다는 걸 알았다',
  ai_tags: [],
  photos: [],
  embedding: null,
  masked: null,
  published_snapshot: null,
  published_at: null,
  visibility: 'private',
  accept_questions: true,
  accept_coffeechat: false,
  pinned: false,
  created_at: '2026-06-30T09:00:00Z',
  updated_at: '2026-06-30T09:00:00Z',
} satisfies Tables<'experience'>;

// 진행 중 활동 (끝 달 없음, 공식 활동 + 기수)
export const myInProgressRow = {
  ...myExperienceRow,
  id: 'exp-2',
  status: 'in_progress',
  activity_name: '대학 축제 운영',
  official_activity_id: 'act-1',
  official_period: 13,
  genre: '행사 운영',
  type: '학생회·행사',
  role: '부스 운영 담당',
  period_start: '2026-09',
  period_end: null,
  did_notes: {},
  pinned: true,
  created_at: '2026-09-10T09:00:00Z',
  updated_at: '2026-09-12T09:00:00Z',
} satisfies Tables<'experience'>;

export const myProfileRow = {
  user_id: 'user-me',
  nickname: '하영',
  school: '수원대학교',
  major_field: null,
  grade: null,
  bio: null,
  school_verified: false,
  show_school: true,
  show_major: false,
  show_grade: false,
  show_bio: false,
  show_qa: true,
  created_at: '2026-06-01T09:00:00Z',
  updated_at: '2026-06-01T09:00:00Z',
} satisfies Tables<'profile'>;

// ── 보관소 (P2-T4) ──
// 최신순(created_at desc, id desc)으로 23개 + 남의 행 1개. 일부러 넣은 함정 (명세_차이 B-01):
//   10·11번째 — 밀리초까지 같고(.123) 그 뒤만 다른 마이크로초 시각 → 쪽 크기 10 이면 경계. Date 로 바꾸면 겹치거나 빠짐
//   20·21번째 — created_at 이 완전히 같은 두 행 → 쪽 크기 20(ARCHIVE_PAGE_SIZE) 의 경계. created_at 만 cursor 면 하나가 빠짐
// 시각 모양은 PostgREST 가 주는 그대로 (소수 6자리 +00:00)
export const SAME_MS_EARLIER = '2026-12-10T01:02:03.123455+00:00';
export const SAME_MS_LATER = '2026-12-10T01:02:03.123456+00:00';
export const SAME_INSTANT = '2026-12-05T09:00:00.000000+00:00';

function row(n: number, created_at: string, extra: Partial<Tables<'experience'>> = {}): Tables<'experience'> {
  return { ...myExperienceRow, id: `exp-a${String(n).padStart(2, '0')}`, activity_name: `보관소 예시 ${n}`, created_at, updated_at: created_at, ...extra };
}

export const archiveRows: Tables<'experience'>[] = [
  // 1~2: 화면 확인용 (MOCK_ID.experience = exp-1)
  { ...myInProgressRow, created_at: '2026-12-26T09:00:00.000000+00:00', updated_at: '2026-12-26T09:00:00.000000+00:00' },
  { ...myExperienceRow, created_at: '2026-12-25T09:00:00.000000+00:00', updated_at: '2026-12-25T09:00:00.000000+00:00' },
  // 3~9
  ...[3, 4, 5, 6, 7, 8, 9].map((n) => row(n, `2026-12-${String(27 - n).padStart(2, '0')}T09:00:00.000000+00:00`)),
  // 10·11: 밀리초까지 같음
  row(10, SAME_MS_LATER),
  row(11, SAME_MS_EARLIER),
  // 12~19
  ...[12, 13, 14, 15, 16, 17, 18, 19].map((n) => row(n, `2026-12-09T${String(30 - n).padStart(2, '0')}:00:00.000000+00:00`)),
  // 20·21: 완전히 같은 시각 — id desc 로 exp-a21 이 먼저
  row(21, SAME_INSTANT),
  row(20, SAME_INSTANT),
  // 22·23
  row(22, '2026-12-01T09:00:00.000000+00:00'),
  row(23, '2026-11-30T09:00:00+00:00'), // 소수 자리 없는 모양도
];

// 남의 공개 경험 — 보관소·상세에 절대 안 나와야 함 ("내 것만" 쿼리 조건 확인용)
export const otherUsersRow: Tables<'experience'> = {
  ...myExperienceRow,
  id: 'exp-other',
  user_id: 'user-2',
  visibility: 'anonymous',
  published_at: '2026-12-26T10:00:00.000000+00:00',
  created_at: '2026-12-26T10:00:00.000000+00:00',
  updated_at: '2026-12-26T10:00:00.000000+00:00',
};

// ── 질문 (P2-T6). real 하영 기록과 같은 짜임: 더 적어보기 2 · 해볼 것 1 · 상상해보기 1 ──
export const questionRowBase = {
  id: 'q-1',
  user_id: 'user-me',
  experience_id: 'exp-1',
  source_activity_name: '동아리 홍보',
  type: 'try_next',
  axis: null,
  text: '포스터 대신 짧은 영상으로 홍보했다면?',
  source: '포스터 제작 · 마감이 밀려 범위를 줄였다',
  generation: 1,
  saved: false,
  memo: null,
  answer: null,
  answered_at: null,
  done_answer: null,
  is_done: false,
  done_dismissed: false,
  done_experience_id: null,
  linked_experience_id: null,
  notify_on_related: false,
  related_new: false,
  related_notified_at: null,
  created_at: '2026-12-20T10:00:05.000000+00:00',
} satisfies Tables<'question'>;

export const questionBatchRowBase = {
  id: 'batch-1',
  user_id: 'user-me',
  experience_id: 'exp-1',
  generation: 1,
  trigger: 'save',
  status: 'done',
  failure_reason: null,
  error_detail: null,
  attempts: 1,
  input_hash: 'hash',
  model: 'claude-sonnet-5-5',
  prompt_version: 'v7',
  no_new: false,
  shown_texts: [],
  created_at: '2026-12-20T10:00:01.000000+00:00',
  finished_at: '2026-12-20T10:00:08.000000+00:00',
} satisfies Tables<'question_batch'>;
