// 내 경험 (Supabase experience 테이블을 앱이 직접 읽음 — 내 데이터만, CLAUDE.md 3장). 변환은 src/api/dbMappers.ts
// 남에게 보이는 모양은 card.ts 의 Card(PublicCard). 이건 본인만 보는 원본
import type { ActivityType, ConditionKey, Genre } from '@/constants/choices';

import type { OrUnknown } from './common';
import type { Visibility } from './publish';

// 회의 11/03: "시작" 없앰 → 진행 중 / 끝 두 개 (CLAUDE.md 4장)
export const EXPERIENCE_STATUSES = ['in_progress', 'done'] as const;
export type ExperienceStatus = (typeof EXPERIENCE_STATUSES)[number];

export type MyExperience = {
  id: string;
  status: OrUnknown<ExperienceStatus>;
  activityName: string;
  officialActivityId: string | null;
  officialPeriod: number | null; // 기수 1~99 (11/20)
  genre: string; // 분야 9개 중 하나 (DB 가 막음). 선택지 목록은 기록 Task 에서 상수로
  type: string | null; // 유형 7개 중 하나, 선택
  role: string;
  periodStart: string; // "2026-03" 처럼 DB 값 그대로
  periodEnd: string | null; // 진행 중이면 null 일 수 있음
  place: string | null;
  didChips: string[];
  didNotes: Record<string, string>; // 칩 → 한 줄 보강 (80자)
  customChips: string[];
  conditions: Record<string, unknown>; // 규모·방식·내 역할·자율성. 키 모양은 기록 Task(T5) 에서 정함 TODO(소윤)
  situationChips: string[];
  situationNotes: Record<string, string>;
  emotionChips: string[];
  oneLiner: string | null;
  aiTags: string[]; // 사용자가 켠 것만 (CLAUDE.md 7장)
  visibility: OrUnknown<Visibility>;
  acceptQuestions: boolean;
  pinned: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string; // 저장 후 수정 버전 체크 (VERSION_CONFLICT)
};
// 안 가져오는 칸: embedding·masked·published_snapshot(서버 전용) · photos(MVP 제외 12/1) ·
// official_org_id·show_org(12/7 운영기관 뺌) · accept_coffeechat(2순위) · user_id(RLS 로 늘 나)

// 기록 저장·수정 입력 (P2-T5a). 기록 화면의 칸(src/features/record/fields.ts RecordFields)과 같은 모양
// 저장소가 DB insert/update 로 바꾼다 (src/api/dbMappers.ts toExperienceWrite). 앱이 못 쓰는 칸(visibility 등)은 여기 없음
export type ExperienceInput = {
  status: ExperienceStatus;
  activityName: string;
  officialActivityId: string | null; // 공식 활동 검색은 서버 — 붙기 전엔 늘 null
  officialPeriod: number | null;
  genre: Genre | null; // 저장 전 검사가 null 을 막음
  type: ActivityType | null;
  role: string;
  periodStart: string; // "YYYY-MM"
  periodEnd: string; // 비면 null 로 저장
  place: string; // 비면 null
  didChips: string[];
  didNotes: Record<string, string>; // 목록 칩·직접 입력 칩 모두 { 칩: 한 줄 }
  customChips: string[]; // 한 일 직접 입력 (REC-04 "+ 직접 입력"). 한 일 칩과 합쳐 3개까지
  conditions: Partial<Record<ConditionKey, string[]>>;
  situationChips: string[];
  situationNotes: Record<string, string>;
  emotionChips: string[];
  oneLiner: string; // 비면 null
};

// 회차 기록 (experience_log, 진행 중 활동, REC-09·09a). id 는 앱이 만듦 (다시 보내도 중복 안 생김)
export type ExperienceLog = {
  id: string;
  experienceId: string;
  logDate: string; // "YYYY-MM-DD"
  // 한 일 (직접 입력 포함). DB 칸이 아직 없어 real 은 늘 빈 목록 (B-14)
  didChips: string[];
  situationChips: string[];
  emotionChips: string[];
  oneLiner: string | null;
  createdAt: string;
};

export type ExperienceLogInput = { logDate: string; didChips: string[]; customChips: string[]; situationChips: string[]; emotionChips: string[]; oneLiner: string };

// 내 경험 가볍게 전부 (3D 탑·알림 설정의 진행 중 목록 — 12/29). 보관소 목록(20개씩)과 따로
export type MyExperienceBrief = Pick<MyExperience, 'id' | 'activityName' | 'genre' | 'status' | 'visibility' | 'periodStart' | 'createdAt'>; // periodStart = 내보내기 기간 필터
