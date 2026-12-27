// 손으로 쓴 서버 응답 타입 — app-types/server-api.ts 에 응답 모양이 없는 것만 (12/22 기준)
// 출처: docs/API_명세서.md 2부 JSON 예시 + main 의 서버 코드(return 문). 서버 모양 그대로(snake_case), 모델 변환은 mappers.ts
//
// ┌ app-types 가 다시 생성되면 지울 것 ────────────────────────────────────────────────
// │ (끝남 12/26) 검색 6개 → components['schemas'] 의 SearchOut 등으로 교체 (PR #39)
// │ (12/27) 소윤 응답 모델은 server/app/responses.py 에 들어옴 (#41: ActivitySearch·PiiCheck·PublishPreview…)
// │   그런데 main 의 app-types/server-api.ts 는 12/22(a0749ee) 뒤로 다시 안 뽑혀서 아직 없음
// │   → 재현·소윤이 server/scripts/gen_app_types.sh 를 돌려 main 에 올리면 아래 9개를 지운다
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
