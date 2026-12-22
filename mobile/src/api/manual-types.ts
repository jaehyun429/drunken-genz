// 손으로 쓴 서버 응답 타입 — app-types/server-api.ts 에 응답 모양이 없는 것만 (12/22 기준)
// 출처: docs/API_명세서.md 2부 JSON 예시 + main 의 서버 코드(return 문). 서버 모양 그대로(snake_case), 모델 변환은 mappers.ts
//
// ┌ app-types 가 다시 생성되면 지울 것 ────────────────────────────────────────────────
// │ 재현이 gen_app_types.sh 로 다시 뽑으면 (TODO(재현): #31 /search 가 타입에 없음)
// │   - SearchMatchRaw, SearchActivityRaw, SearchContentRaw, SearchQaRaw, SearchGroupRaw, SearchResponseRaw
// │     → components['schemas'] 의 검색 응답 모델로 교체
// │ 소윤이 server/app/responses.py 에 응답 모델을 넣으면 (TODO(소윤), 지금 응답이 unknown)
// │   - ActivitySearchItemRaw, ActivitySearchResponseRaw   ← GET /activities/search
// │   - MaskSuggestionRaw, PiiWarningRaw, PublishPreviewRaw ← POST /publish/preview
// │   - PublishConfirmRaw                                    ← POST /publish/confirm
// │   - UnpublishRaw                                         ← POST /publish/unpublish
// │   - PublishSettingsRaw                                   ← POST /publish/settings
// │   - PublishStatusRaw                                     ← GET /publish/status/{id}
// │   - PiiCheckRaw                                          ← POST /pii-check
// │ 소윤이 서버 미구현 7개를 만들면 (TODO(소윤), 지금 서버에 엔드포인트 자체가 없음 → mock 만)
// │   - PublicProfileRaw                                     ← GET /profiles/{id}
// │   - SummarizeRaw                                         ← POST /summarize
// │   - FlowSummaryRaw                                       ← POST /flow-summary
// │   - QaAskReq, QaAnswerReq, HelpfulReq, ReportReq         ← POST /qa, /qa/{id}/answer, /qa/{id}/helpful, /reports (요청 모양)
// │ 지운 뒤 mappers.ts 의 import 만 components['schemas'][...] 로 바꾸면 된다 (mapper 본문은 그대로)
// └──────────────────────────────────────────────────────────────────────────────────
import type { components } from '@server-api';

type PublicCardRaw = components['schemas']['PublicCard'];

// ── 공식 활동 (소윤) ──
export type ActivitySearchItemRaw = {
  id: string;
  name: string;
  organizer: string | null;
  record_count: number | null;
  genre: string | null;
  type: string | null;
  has_orgs: boolean;
};
export type ActivitySearchResponseRaw = { items: ActivitySearchItemRaw[] };

// ── 공개 (소윤) ──
export type MaskSuggestionRaw = { field: string; original: string; suggested: string | null; reason: string };
export type PiiWarningRaw = { field: string; chip?: string; pattern: string };
export type PublishPreviewRaw = {
  preview: PublicCardRaw;
  mask_suggestions: MaskSuggestionRaw[];
  pii_warnings: PiiWarningRaw[];
  preview_hash: string;
};
export type PublishConfirmRaw = {
  experience_id: string;
  visibility: string;
  published_at: string;
  accept_questions: boolean;
  masked: string[];
};
export type UnpublishRaw = { experience_id: string; visibility: 'private' };
export type PublishSettingsRaw = { experience_id: string; accept_questions: boolean };
export type PublishStatusRaw = {
  experience_id: string;
  visibility: string;
  published_at: string | null;
  accept_questions: boolean;
  changed_since_publish: boolean;
};

// ── 연락처 (소윤) ──
export type PiiCheckRaw = { found: { type: string; span: [number, number] }[]; cleaned: string };

// ── 찾아보기 검색 (재현, #31) ──
export type SearchMatchRaw = { field: string; key: string | null; text: string; start: number; end: number };
export type SearchActivityRaw = {
  id: string;
  name: string;
  organizer: string | null;
  genre: string | null;
  type: string | null;
  experience_count: number | null;
  matches: SearchMatchRaw[];
};
export type SearchContentRaw = { card: PublicCardRaw; matches: SearchMatchRaw[] };
export type SearchQaRaw = {
  id: string;
  experience_id: string;
  activity_name: string | null;
  question: string;
  answer: string | null;
  status: string;
  is_mine: boolean;
  matches: SearchMatchRaw[];
};
export type SearchGroupRaw<T> = { items: T[]; total: number; next_cursor: string | null };
export type SearchResponseRaw = {
  activities: SearchGroupRaw<SearchActivityRaw> | null;
  content: SearchGroupRaw<SearchContentRaw> | null;
  qa: SearchGroupRaw<SearchQaRaw> | null;
};

// ── 서버 미구현 7개 (소윤) — 명세 2부 예시 기준, 서버가 생기면 다시 맞춤 ──
// 비공개 항목은 키 자체가 없음 (optional), 미입력은 null
export type PublicProfileRaw = {
  nickname: string;
  school?: string | null;
  major_field?: string | null;
  grade?: string | null;
  cards: PublicCardRaw[];
  qa_visible: boolean;
};
export type SummarizeRaw = {
  suggested_chips: { did: string[]; situation: string[]; emotion: string[] };
  already_selected: string[];
  follow_up: string[];
};
export type FlowSummaryRaw = { summary: string | null; log_count: number };
export type QaAskReq = { experience_id: string; type: string; question: string };
export type QaAnswerReq = { answer: string };
export type HelpfulReq = { chip: string; text: string | null };
export type ReportReq = { target_type: string; target_id: string; reason: string; note: string | null; block: boolean };
