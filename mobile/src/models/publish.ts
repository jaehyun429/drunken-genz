// 공개·연락처·공식 활동 (소윤). 서버 응답 타입이 아직 없어 명세 2부 + 서버 코드 기준 (src/api/manual-types.ts)
import type { Card } from './card';
import type { OrUnknown } from './common';

export const VISIBILITIES = ['private', 'anonymous', 'profile'] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const PII_TYPES = ['phone', 'email', 'sns'] as const;
export type PiiType = (typeof PII_TYPES)[number];

// 가림 제안 (기수, 글 속 학교 이름). suggested 가 null 이면 칸을 지움
export type MaskSuggestion = { field: string; original: string; suggested: string | null; reason: string };

// 보강글이면 chip 이 어느 칩의 보강인지
export type PiiWarning = { field: string; chip: string | null; pattern: OrUnknown<PiiType> };

export type PublishPreview = {
  // 제안을 다 받아들이고 흐리기까지 적용한 모습
  card: Card;
  maskSuggestions: MaskSuggestion[];
  piiWarnings: PiiWarning[];
  previewHash: string;
};

export type PublishConfirmResult = {
  experienceId: string;
  visibility: OrUnknown<Visibility>;
  publishedAt: string;
  acceptQuestions: boolean;
  masked: string[];
};

export type PublishStatus = {
  experienceId: string;
  visibility: OrUnknown<Visibility>;
  publishedAt: string | null;
  acceptQuestions: boolean;
  // true 면 "다시 공개할까요?"
  changedSincePublish: boolean;
};

export type UnpublishResult = { experienceId: string };
export type PublishSettingsResult = { experienceId: string; acceptQuestions: boolean };

// span 은 [시작, 끝) 위치
export type PiiCheck = { found: { type: OrUnknown<PiiType>; span: [number, number] }[]; cleaned: string };

// 공식 활동 검색 (기록 1단계). hasOrgs 는 12/7 회의로 늘 false
export type ActivitySearchItem = {
  id: string;
  name: string;
  organizer: string | null;
  // 5 미만이면 null
  recordCount: number | null;
  genre: string | null;
  type: string | null;
  hasOrgs: boolean;
};
