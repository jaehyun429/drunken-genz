# API 명세서 v0.3.5

v0.1 (11/06) → v0.2 (11/09) · 개발팀 회의 + 하영 "앱 ↔ 서버 경계 정리" 반영 → v0.3 (11/14) · 소윤 검토 9건 반영 → v0.3.1 (11/14) · 재현 섹션(질문·알림·백그라운드) 구현 기준으로 갱신 → v0.3.2 (11/17) · 질문 생성 11/14 기획 변경 반영 (4개 고정, 더 적어보기, 재생성 24시간) → v0.3.3 (11/22) · 분석 응답 처리 11/16 기획 변경 반영 (근거 수 순, 확인 중, 아니에요 한 번 다시) → v0.3.4 (11/22) · 알림 구현 기준으로 갱신 (푸시 판단 컬럼, 묶음 함수, 푸시 data 모양)

> **v0.2 대비 바뀐 곳 표시** — 줄 끝의 `[수정 #N]`은 PR #1 설명 표의 N번 항목, `[v0.3.1]`은 재현 PR 에서 바뀐 곳, `[v0.3.2]`는 11/14 기획 변경(PRD 7.2·7.2.1, 기능명세서 14.1)을 반영한 곳, `[v0.3.3]`은 11/16 기획 변경(기능명세서 15장)을 반영한 곳, `[v0.3.4]`는 알림을 구현하면서 채운 곳(이슈 #18). 지운 내용은 ~~취소선~~으로 남김. 리뷰가 끝나면 표시는 지움

구조가 두 갈래라 명세도 두 부분입니다.

- **1부 — 앱이 Supabase에 직접 하는 것** — **내 데이터만**. 내 경험, 내 회차, 내 담기·메모, 내 알림 읽음
- **2부 — 앱이 FastAPI에 요청하는 것** — 남이 관련되거나 규칙(개수 제한·익명·스냅샷)이 붙은 것 전부 + AI

경계 원칙 (11/09 합의): 내 데이터는 앱 직접 / 남이 관련되거나 규칙 붙으면 서버 / 상태가 바뀌는 순간은 서버가 확정.

---

## 0. 공통

**인증** — 모든 요청에 Supabase JWT. 앱은 `supabase.auth.getSession()`으로 꺼내서 FastAPI 호출 시 `Authorization: Bearer <token>`. FastAPI는 Supabase가 공개하는 공개키(JWKS, `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`)로 서명을 검증하고 `sub`에서 `user_id`를 꺼냄. 프로젝트의 서명 키가 ECC(P-256)라 토큰은 ES256으로 옴. 예전 방식(HS256, JWT secret)의 토큰도 secret을 넣어 둔 서버는 받음. 검증 실패는 401 `UNAUTHENTICATED`. 앱이 할 일은 그대로.

**앱에 넣는 키** — `anon`만. `service_role`은 FastAPI 환경변수에만.

**에러 형식**
```json
{ "error": { "code": "QA_DAILY_LIMIT", "message": "디버깅용 설명", "details": { "field": "..." } } }
```
앱은 `code`만 보고 문구를 고름. `message`는 사람이 읽는 디버깅용.

| HTTP | code | 언제 |
|---|---|---|
| 401 | `UNAUTHENTICATED` | 로그인 만료 |
| 403 | `FORBIDDEN` | 남의 데이터 수정 시도 |
| 404 | `NOT_FOUND` | 없음, 비공개로 내려감, **차단 관계** (차단 티 안 나게 403 대신 이걸로) |
| 400 | `VALIDATION_FAILED` | 글자 수·칩 개수 위반. `details.field`. 요청 모양 자체가 틀린 경우(필수 값 없음, 숫자 칸에 글자)도 422 가 아니라 이 코드로 주고 `details.fields = [{"field": "body.text", "type": "missing"}]` `[v0.3.9]` (12/22 하영님 요청) |
| 409 | `VERSION_CONFLICT` | 저장 후 수정 충돌 (`updated_at` 다름) |
| 409 | `PUBLISH_PREVIEW_STALE` | 미리보기와 확정 결과가 달라짐 |
| 429 | `QUESTION_REGEN_LIMIT` | AI 질문 재생성 횟수 초과. 기록당 24시간에 1번 + 더 적어보기에 답할 때마다 1번. `details.limit`, `details.window_hours` `[v0.3.2]` |
| 429 | `QUESTION_SAVE_LIMIT` | 질문 담기 20개 초과 |
| 429 | `ANALYSIS_CRITERIA_LIMIT` | 선택 기준 문장 새로 받기 하루 3회 초과 `[v0.3.14]` |
| 429 | `QA_DAILY_LIMIT` | ~~Q&A 하루 5개 초과~~ **1/2 부터 안 나옴** (12/28 회의: 질문 수 제한 없음). 호환 때문에 코드만 남김 |
| 429 | `QA_PER_CARD_LIMIT` | ~~Q&A 카드당 3개 초과~~ **1/2 부터 안 나옴** (〃) |
| 409 | `HELPFUL_ALREADY_SENT` | 도움이 된 이유 중복 |
| 403 | `PROFILE_VERIFICATION_REQUIRED` | 학교 인증 없이 프로필 공개 시도 |
| 403 | `WRITE_RESTRICTED` | 글쓰기 제한 중 새 질문·답변 (인정된 신고 3회 → 7일, POL-16). `details.until` = 풀리는 시각 `[12/27]` |
| 503 | `AI_UNAVAILABLE` | AI 실패·지연. 앱은 조용히 넘어감 |
| 500 | `INTERNAL` | 그 외 |

**응답 호환 규칙** — 필드 추가 자유. 삭제·이름 변경 금지. enum 값 추가는 미리 공지(앱은 모르는 값 오면 기본 처리). non-null → nullable도 변경으로 침.

**타입** — Supabase `supabase gen types typescript`, FastAPI OpenAPI → `openapi-typescript`. 응답 예시 JSON이 확정되면 앱은 서버 완성 전에 목업으로 진행.

**시간** — 전부 UTC ISO 8601. 기간(월)은 `"2026-03"` 문자열. 리마인드·방해 금지 시간은 **일단 Asia/Seoul 고정** (사용자별 시간대는 후순위).

**ID** — UUID. `experience_log`는 **앱이 생성해서 보냄** (재전송 중복 방지).

**공개 카드 모양 (PublicCard)** — 탐색 목록, 카드 상세, 관련 경험에서 **같은 형태**로 내려줌.
```json
{
  "experience_id": "uuid",
  "activity_name": "...",
  "genre": "...",
  "role": "...",
  "did_chips": ["..."],
  "one_liner": "...",
  "official_activity": { "id": "uuid" | null, "name": "...", "verified": false, "org": "수원대학교" | null, "period": 13 | null } | null,
  "published_at": "...",
  "accept_questions": true,
  "qa_count": 2,
  "is_mine": false,
  "period_start": "2026-03" | null, "period_end": "2026-06" | null, "period_hidden": false,
  "blurred": false
}
```
`activity_name`·`role`·`place` 등은 **가림 적용된 값**. 원본은 절대 안 나감.
- 공식 활동을 고른 기록은 `activity_name` = 공식 이름. 자유 입력 활동명은 본인만 봄 (11/29 지은 "익명 경험 공개 방식")
- **흐리기 (11/29)** — 카드를 내려줄 때마다 공개 기록 수를 다시 셈. 기록이 지워지면 다시 흐려짐. 기준 숫자는 앱에 안 내려감
  - `role`: 같은 활동·같은 역할 공개 기록이 5개 미만이면 넓힌 말 ("행사기획팀 팀장" → "행사 운영 담당")
  - `period_*`: 운영기관이 있는 기록이고 같은 기관·같은 해가 5개 미만이면 `null`, `period_hidden: true`
  - `official_activity.org`: 같은 활동·같은 기관 공개 기록이 5개 미만이거나 작성자가 학교명 숨김을 골랐으면 `null`
  - `official_activity.period`: 기수. 미리보기에서 가리면 `null`
  - `blurred`: 위 중 하나라도 흐렸으면 true → 앱이 "ⓘ 익명 보호를 위해 일부 정보는 넓게 표시돼요" 툴팁

---

## 1부. Supabase 테이블과 접근 규칙

### 앱이 직접 접근하는 테이블 — RLS는 `user_id = auth.uid()` 하나

### 1.1 experience — 경험 (소윤)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid | PK. 기본값이 있지만 **앱이 만들어 보내도 됨** (01/02, B-03). 응답이 끊겨 다시 보내면 `23505`(`experience_pkey`) → 이미 저장된 것 |
| user_id | uuid | auth.users 참조 |
| status | text | `in_progress` / `done` |
| activity_name | text | 2~40자 |
| official_activity_id | uuid | nullable |
| official_period | smallint | nullable, 1~99. 기수 (공식 활동을 고른 뒤 선택). 공개 카드에도 들어감 — 미리보기에서 가리기 제안 (11/20) |
| official_org_id | uuid | nullable. 운영기관 (11/29). 고른 공식 활동의 기관 목록(`GET /activities/{id}/orgs`)에서만 — 다른 활동의 기관이면 DB가 막음 |
| show_org | bool | 기본 true. 남에게 학교명(운영기관)까지 보여도 되는지. false 면 스냅샷에 기관이 안 들어감 (11/29) |
| genre | text | **분야** 9개 중 1 (화면 말은 "분야", 컬럼 이름은 그대로): `행사 운영` `개발·IT` `디자인·콘텐츠` `음악·공연` `연구·실험` `교육·멘토링` `경영·마케팅` `서비스·응대` `기타` |
| type | text | **유형**, nullable: `동아리·학회` `팀플·공모전` `대외활동` `학생회·행사` `아르바이트` `봉사·멘토링` `수업·캡스톤` `기타` (`기타` 01/02 추가) |
| role | text | 2~20자 |
| period_start | text | `"2026-03"` |
| period_end | text | nullable (진행 중) |
| place | text | nullable, 30자 |
| did_chips | text[] | 1~3개 |
| did_notes | jsonb | `{ "칩이름": "보강글" }` |
| custom_chips | text[] | 직접 입력한 칩 |
| conditions | jsonb | `{ "scale": [...], "method": [...], "my_role": [...], "autonomy": [...] }` |
| situation_chips | text[] | 최대 2 |
| situation_notes | jsonb | |
| emotion_chips | text[] | 최대 2 |
| one_liner | text | nullable, 100자 |
| ai_tags | text[] | 정리 확인에서 사용자가 켠 것만 |
| photos | text[] | Storage 경로 |
| pinned | bool | 보관소 상단 고정 |
| **visibility** | text | `private` / `anonymous` / `profile`. 기본 `private`. **앱이 못 바꿈** |
| **accept_questions** | bool | 기본 true. 앱이 못 바꿈 — 공개 확정 때(`/publish/confirm`) 고르고, 이후엔 `/publish/settings`로 바꿈 `[수정 #4]` |
| **accept_coffeechat** | bool | 기본 false. 앱이 못 바꿈 |
| **published_snapshot** | jsonb | 공개 시점 복사본. 앱이 못 바꿈 |
| **masked** | jsonb | 가림 처리된 필드. 앱이 못 바꿈 |
| **published_at** | timestamptz | 공개 시각. "다시 공개할까요?" 판단용. 앱이 못 바꿈 |
| **embedding** | vector(1024) | 재현이 웹훅으로 채움. 앱이 못 바꿈 |
| created_at, updated_at | timestamptz | `updated_at`은 버전 체크용. 수정할 때마다 DB 트리거로 자동 갱신 `[수정 #5]`. 굵은 칸(공개 설정·임베딩)만 바뀔 때는 안 올라감 (11/29) |

*v0.1의 `draft_step` 삭제 — 임시저장은 폰에만.*

**RLS**
- 본인: select 전부. insert·update는 **굵은 컬럼 제외** (컬럼 권한 REVOKE 또는 트리거로 막음)
- 남: **원본 테이블 접근 불가.** 공개 카드는 `experience_public` 뷰 또는 FastAPI로만

**published_snapshot 모양 (11/20)** — 공개 확정 순간의 복사본. 키 이름은 experience 컬럼과 같음. 원본을 나중에 고쳐도 안 바뀜
```json
{
  "status": "done", "activity_name": "...", "official_period": 13 | null, "genre": "...", "type": "..." | null, "role": "...",
  "period_start": "2026-03", "period_end": "2026-06" | null, "place": "..." | null,
  "did_chips": [], "did_notes": {}, "custom_chips": [], "conditions": {},
  "situation_chips": [], "situation_notes": {}, "emotion_chips": [], "one_liner": "..." | null, "ai_tags": [],
  "official_activity": { "id": "uuid", "name": "...", "verified": true } | null,
  "official_org": { "id": "uuid", "name": "수원대학교" } | null,
  "role_broad": "행사 운영 담당",
  "snapshot_version": 2
}
```
- v2 (11/29): 공식 활동을 고르면 `activity_name` = 공식 이름. `official_org` 는 학교명 숨김(`show_org=false`)이면 `null`. `role_broad` 는 같은 역할이 적을 때 카드에 대신 보일 말 (분야별 "○○ 담당", 기타는 "참여자" — 12/1 결정)
- 가림을 받아들인 칸(`activity_name`·`role`·`place`·`one_liner`)은 **가린 값으로 들어감**. 원래 글자는 어디에도 안 남음
- 기수(`official_period`)는 기본으로 들어가고, 미리보기에서 늘 "가릴까요?"를 물음. 가리면 `null` (11/20)
- 안 넣는 것: id·user_id, 사진(공개는 나중), `pinned`, 공개 설정, 시각들
- `masked` = 가린 칸 이름 목록 `["place", "role"]`
- 만드는 곳: `server/app/publish/snapshot.py` `make_snapshot()`. 모양을 바꾸면 `snapshot_version`을 올림

**뷰 experience_public** — `visibility != 'private'`이고 `published_snapshot`이 있는 행만. 칸: `experience_id, user_id, published_snapshot, masked, published_at, accept_questions, visibility, blur_counts` (원본 칸은 없음. 11/20 `visibility` 추가 — 프로필 화면은 `profile`만. 11/29 `blur_counts` = 흐리기 숫자 `{org_count, year_count, role_count}`, 서버만 읽음). 뷰는 `security_invoker`로 만들어 RLS가 적용되게 하고, 차단 관계 필터는 FastAPI 쿼리에서 건다 (요청한 사용자 id 기준 — 서버는 `service_role`로 읽어서 DB가 누가 보는지 모름). **앱은 이 뷰도 직접 안 읽음** — FastAPI가 읽어서 PublicCard로 내려줌. `[수정 #2]`

**앱이 하는 호출**
```js
// 저장 (필수 단계를 채운 뒤 한 번. 단계별 upsert 아님). id 는 앱이 만들어 보내면 다시 보내도 하나만 (01/02)
supabase.from('experience').insert({ id: uuid(), ...fields })

// 수정 (버전 체크)
supabase.from('experience').update({ ...fields }).eq('id', id).eq('updated_at', lastSeen)
// 0행 갱신이면 VERSION_CONFLICT 처리

// 내 보관소 (cursor)
supabase.from('experience').select('*').eq('user_id', me)
  .order('created_at', { ascending: false }).lt('created_at', cursor).limit(20)
```

### 1.2 experience_log — 회차 기록 (소윤)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid | **앱이 생성** |
| experience_id | uuid | status가 in_progress인 것만 |
| user_id | uuid | |
| log_date | date | 기본 오늘 |
| did_chips | text[] | 한 일 칩, 최대 3. **01/02 추가.** 필수지만 예전 회차가 비어 있어 DB 는 0개도 받음 — 1개 이상은 앱이 검사 |
| custom_chips | text[] | 한 일 직접 입력 칩, 최대 3. 01/02 추가 |
| situation_chips | text[] | 1~2 |
| emotion_chips | text[] | 0~2, 선택 (01/02). ~~1개 (11/16 피그마 기준)~~ |
| one_liner | text | |
| extras | jsonb | 접힌 선택 항목 |
| created_at | timestamptz | |

RLS: 본인만. 저장할 때 `experience_id`도 본인 경험이어야 함. 공개된 경험의 회차는 흐름 요약만 `published_snapshot`에. `[수정 #6]`

### 1.3 question — AI 질문 (재현) `[v0.3.1]`

| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid | |
| experience_id | uuid | **nullable, 경험 삭제 시 null** — 담은 질문은 경험이 지워져도 남김. 안 담은 질문은 트리거로 같이 삭제 |
| user_id | uuid | |
| source_activity_name | text | 출처 경험의 활동명 복사. 경험이 지워진 뒤 "삭제된 기록: {활동명}" 표시용 |
| **type** | text | `try_next`(내가 고를 수 있는 것을 바꾼 질문) / `imagine`(고를 수 없었던 것을 바꾼 질문) / `write_more`(더 적어보기: 기록에 안 적힌 것을 묻는 질문). 앱이 못 바꿈. **`write_more` 는 v0.3.2 에서 추가된 값** — 앱은 모르는 값이면 숨김 `[v0.3.2]` |
| **axis** | text | 바꾼 변수 하나. try_next: `role` `scale` `method` `autonomy` `did` `field` `decision`(내가 내린 결정인 상황 칩) / imagine: `situation` `external` / write_more: 빈 칸 이름 `gap_action`(내가 한 일·이유) `gap_result`(결과·배움) `gap_situation`(상황). 앱이 못 바꿈 `[v0.3.2]` |
| **text** | text | 질문 본문. 한 문장, 40자 이내 (PRD 7.2 제안 수치) `[v0.3.2]`. 앱이 못 바꿈 |
| **source** | text | "어느 칩·어느 문장에서". `write_more` 는 서버가 빈 칸 이름(`내가 한 일·이유` / `결과·배움` / `상황`)을 넣음 `[v0.3.2]`. 앱이 못 바꿈 |
| **is_done** | bool | 내 다른 기록과 겹침 (서버 판정). 앱이 못 바꿈 |
| **done_experience_id** | uuid | 겹친다고 판정한 내 기록. nullable. 앱이 못 바꿈 |
| done_dismissed | bool | 자동 판정이 틀렸을 때 사용자가 "아니에요" — 앱이 바꿈. 화면 표시는 `is_done and not done_dismissed` 또는 `linked_experience_id is not null` |
| saved | bool | 담기 — 앱이 바꿈 |
| memo | text | imagine 메모 — 앱이 바꿈 |
| done_answer | text | '이미 해봤어요'를 누르고 남기는 답 (EXP-01b-2-③, 선택). 1~80자, nullable, 더 적어보기 질문에는 못 씀 — 앱이 바꿈. 길이와 AI 입력 여부는 `TODO(기획)` (지금: 서버는 이 칸을 안 읽음) `[v0.3.13]` |
| linked_experience_id | uuid | 해봤어요 직접 연결 — 앱이 바꿈. 내 경험만 가리킬 수 있음 (트리거) |
| notify_on_related | bool | 관련 경험 0개일 때 "새 경험이 생기면 알려드릴까요?" 좋아요 — 앱이 바꿈 (지은 11/14) |
| related_new | bool | 새 관련 경험이 붙었음 표시. 서버가 켜고 앱이 끔 |
| **answer** | text | 더 적어보기에 사용자가 쓴 답. 1~80자. `write_more` 만. nullable. **앱이 직접 못 씀** → `POST /questions/{id}/answer` `[v0.3.2]` |
| **answered_at** | timestamptz | 답한 시각. nullable. 앱은 `type = 'write_more' and answered_at is not null` 인 질문을 목록에서 숨김 `[v0.3.2]` |
| generation | int | 재생성 회차 |
| created_at | timestamptz | |

RLS: 본인만. 앱이 update 할 수 있는 컬럼은 `saved` `memo` `done_answer` `linked_experience_id` `done_dismissed` `notify_on_related` `related_new` 일곱 개 — 컬럼 권한(GRANT)으로 막음. insert·delete 는 서버만. 담기 20개 제한은 앱이 먼저 카운트 읽고 막고, DB 트리거는 2차 방어 (`QUESTION_SAVE_LIMIT`).

**질문 개수** `[v0.3.2]`: 경험 하나당 **4개 고정** (11/14 기획 변경). 더 적어보기 0~2개 + 나머지는 해볼 것·상상해보기 (각 1개 이상). 나머지가 4개면 2+2, 3개면 해볼 것 2 + 상상해보기 1, 2개면 1+1. 진행 중 활동도 활동 단위로 4개. 모델이 4개를 못 채우면 있는 만큼만 저장 (`TODO(기획)`). ~~2~4개 (11/10 회의)~~ ~~try_next 2 + imagine 2 고정~~

**더 적어보기** `[v0.3.2]`: 한 번에 만든 질문을 `created_at` 순으로 읽으면 더 적어보기가 앞에 온다. 관련 경험 연결·담기 없음 (`saved` 를 켜면 DB 가 거부, `/related` 는 400). 답은 서버가 `answer` 에 저장하고 다음 질문 생성의 입력(기록 원문)으로 씀. 답한 칸은 다시 묻지 않음. **답을 `question` 행에 두는 건 임시** — 기록의 어느 칸에 넣을지는 `/summarize` 의 `follow_up` 답 저장 위치와 같은 문제라 지은 확인 뒤 옮길 수 있음 (5장).

### 1.3a question_batch — 질문 생성 기록 (재현) `[v0.3.1 신규]`

생성 한 번 = 한 행. 앱은 **이 행의 `status`를 보고 "준비 중"을 띄움** (폴링 또는 Realtime).

| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid | |
| experience_id, user_id | uuid | |
| generation | int | `question.generation`과 같음 |
| trigger | text | `save`(저장 웹훅·sweep) / `user`(재생성 버튼). 재생성 횟수 제한은 `user`만 셈 |
| status | text | `pending` / `done` / `failed` |
| failure_reason | text | `connection`(요청 안 감·시간 초과·모델 서버 다운 → 앱이 "다시 시도" 버튼) / `model`(응답 깨짐 → 다시 눌러도 안 되니 안내만). nullable |
| attempts | int | 서버 자동 재시도 횟수 (최대 3). 재생성 횟수에 안 셈 |
| input_hash, model, prompt_version | text | 입력 해시는 기록으로 남김. ~~같은 입력 해시면 LLM 안 부르고 이전 결과 복사~~ → 재생성은 이전에 보여준 질문과 안 겹쳐야 해서 복사하지 않음 `[v0.3.2]` |
| no_new | bool | 재생성했는데 이전 질문과 안 겹치는 새 질문이 없었음. 이때 질문은 그대로 두고 `status = done`. 앱은 "새로 만들 질문이 없어요" 표시 `[v0.3.2]` |
| shown_texts | jsonb | 이 생성에서 보여준 질문 본문 목록. 다음 재생성이 겹치지 않게 서버가 읽음. 앱은 안 써도 됨 `[v0.3.2]` |
| created_at, finished_at | timestamptz | |

RLS: 본인 select 만. 쓰기는 서버만.

### 1.3b related_cache · analysis_run · analysis_pattern (재현) `[v0.3.1 신규]`

- `related_cache(question_id, filter) → items jsonb, computed_at` — 관련 경험 결과 캐시. **앱 접근 없음** (서버가 PublicCard 로 바꿔 내려줌). 질문이 지워지면 cascade
- `analysis_run(user_id PK) → record_count, criteria, input_hash, last_updated` — 사용자당 1행. 앱 읽기만
- `analysis_pattern(id, user_id, text, evidence jsonb, feedback, edited_text, hidden, feedback_at, feedback_evidence_count, reask, reask_new_count, resurfaced, excluded)` — 패턴 + 피드백. `feedback='no'` 면 `hidden`. 앱 읽기만. 피드백은 `/analysis/feedback` 으로. 보관소 '내 분석'은 앱이 이 테이블에서 `feedback in ('yes','edit') and not hidden` 을 직접 읽는다 (서버 API 없음) `[v0.3.3]`
  - `feedback_at`·`feedback_evidence_count`: 마지막으로 응답한 시각과 그때의 근거 수. `reask`: `more_evidence` | `repeated` | null (다시 묻는 카드). `reask_new_count`: `repeated` 일 때 새 기록 수. `resurfaced`: 아니에요 뒤에 한 번 다시 보여줬음. `excluded`: 다시 보여준 뒤 또 아니에요 (영구 제외). DB 는 `004_jaehyun_analysis_1116.sql` `[v0.3.3]`

### 1.4 notification — 알림 (재현) `[v0.3.1]`

| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid | |
| user_id | uuid | |
| type | text | 10종 (new_question / answer / helpful / saved / related_found / reminder / draft / verification / coffeechat_request / coffeechat_result). 커피챗 2종은 종류만 두고 안 만듦. **+ 신고·이용 제한 6종 (소윤 12/27, 분류 `moderation`)**: `report_received`·`report_deleted`·`report_restored`(신고한 사람), `content_deleted`(쓴 사람, `{report_id, reason}` → QA-05a), `write_restricted`(`{until}`), `restriction_lifted`. 분류를 꺼도 푸시만 안 감 |
| payload | jsonb | 이동할 화면 정보. 예: `{ "experience_id", "qa_id" }`, related_found 는 `{ "question_ids": [...] }` (하나면 그 질문으로 바로) |
| grouped_key | text | 묶음 키 `종류:경험id:KST날짜`. `(user_id, grouped_key)` 유니크 |
| count | int | 묶음 개수. 같은 키로 또 생기면 **행을 새로 만들지 않고 +1** ("질문 1→3개"). 푸시는 첫 건만 (지은 11/14) |
| read | bool | **앱이 바꿀 수 있는 유일한 컬럼** |
| pushed_at | timestamptz | 실제 푸시 시각. ~~방해 금지(22~08 KST)에 생긴 건 null 로 쌓였다가 08:00 에 "밤사이 알림 N개" 하나로 푸시~~ 방해 금지 시간은 없앰 (11/24 회의) `[v0.3.10]` |
| push_checked_at | timestamptz | 서버가 푸시를 보낼지 판단을 끝낸 시각. null = 아직 안 봄(저녁 6시 푸시를 기다리는 것 포함). 분류를 꺼 뒀거나 기기가 없어 안 보낸 알림은 이 값만 있고 `pushed_at` 은 null. 앱은 안 써도 됨 `[v0.3.4]` |
| created_at | timestamptz | |

`[v0.3.4]` 구현하면서 채움 (이슈 #18)
- 행은 DB 함수 `notification_add(user, type, payload, grouped_key, bump)` 로만 만든다 (트리거와 FastAPI 공용, 앱은 실행 못 함). 묶음 키가 같으면 `count + 1`, `payload` 는 가장 최근 것으로, `read` 는 다시 `false`
- 종류별 묶음: `new_question` 은 같은 카드·같은 날 한 행, `answer` 는 개별, `related_found`·`helpful` 은 하루 한 행, `saved` 는 저녁 6시부터 다음 날 6시까지를 한 행으로 (`count` = 그동안 '도움이 됐어요'를 누른 사람 수, 취소한 사람은 빠짐. 0명이 되면 아직 안 보낸 행은 지움) `[v0.3.18]`, `reminder` 는 활동·날짜당 한 번 (기획 "1117 수정" 알림 표)
- 푸시 `data`: `{ "notification_id", "type", "payload" }` (payload 는 행의 것 그대로). ~~아침 묶음이면 `{ "type": "digest", "count": N }`~~ 아침 묶음 푸시는 없앰 `[v0.3.10]`
- 푸시 문구(서버가 만듦): 「활동명」에 질문이 왔어요 / 남긴 질문에 답변이 달렸어요 / 담은 질문에 맞는 경험이 N개 생겼어요 / 누군가 내 경험이 도움이 됐다고 남겼어요 / 「활동명」 이번 주 기록을 남겨볼까요? / ~~밤사이 알림 N개가 있어요~~. 알림함 화면 문구는 앱이 `type`·`count`·`payload` 로 만듦
- 푸시는 1분마다 서버가 밀린 알림을 보고 보냄. 등록된 기기 전부에. 하루 넘게 밀린 것은 안 보냄
- ~~방해 금지에 생긴 알림이 2개 이상이면 방해 금지가 끝난 뒤 하나로, 1개면 그 알림 그대로 보냄~~
- `[v0.3.10]` 11/24 회의·기능명세서 16장 반영 (이슈 #22)
  - **방해 금지 시간 없음.** 밤에 생긴 알림도 바로 푸시한다. `quiet_start`·`quiet_end` 칸은 남아 있지만 서버가 읽지 않는다
  - **켜고 끄는 단위는 6가지 분류** (1.5 의 `types`). 분류를 끄면 그 분류의 푸시를 안 보낸다
  - **내 경험이 닿은 곳(`helpful`, `saved`)의 푸시는 저녁 6시(한국 시간).** 알림함에는 생긴 즉시 쌓이고 푸시만 그 뒤 처음 오는 18:00 에 나간다 (6시를 넘겨 생긴 것은 다음 날 6시). 추천 경험(`related_found`)은 그대로 오전 9시
  - 푸시에 `collapseId`·`tag` (= `notification_id`) 를 싣는다. 같은 값으로 다시 보내면 휴대폰에 떠 있는 알림이 바뀐다 (iOS 는 `collapseId`, 안드로이드는 `tag`). 지금은 묶음의 첫 건만 보내므로 실제로 바꿔 끼우는 일은 없다
  - 안드로이드 알림 채널: 서버는 `channelId` 를 아직 싣지 않는다. 앱이 채널 6개(분류 이름과 같은 id)를 만든 뒤에 켠다. 없는 채널로 보내면 알림이 안 뜬다
- `notification_setting.types` 에서 끈 분류: **푸시만 안 보내고 알림함에는 쌓임** `TODO(기획)`. `push_enabled: false` 도 같음
- `activity_new` `[v0.3.15]`: 담아 둔 활동(알림 켬)에 새 공개 경험이 생기면 매일 한국 시간 9시대에 활동마다 한 행. `count` = 마지막으로 알린 뒤 공개된 경험 수 (내 카드와 차단 관계는 안 셈), `payload` = `{ activity_id, activity_name }`. 분류는 `recommend`. 종류가 하나 늘어난 것이라 앱은 모르는 종류면 기본 처리 (DB 는 `012`)
- `related_found` `[v0.3.5]`: 매일 한국 시간 9시대에 서버가 사용자당 한 행을 만든다. `count` = 새로 붙은 경험 수 (경험 하나가 질문 여러 개에 맞아도 한 번, 지금 볼 수 없는 카드와 내 경험은 안 셈), `payload.question_ids` = 새 경험이 붙은 질문들. 9시 뒤에 붙은 것은 다음 날 아침. 한 번 알린 질문은 사용자가 안 열어 봐도 다시 알리지 않는다 (`question.related_notified_at`, 서버만 씀)
- `reminder` `[v0.3.5]`: `notification_setting.reminders` 에 사용자가 넣은 활동만, 고른 요일·시간(한국 시간)에 한 행. `payload` 는 `{ "experience_id" }`. 진행 중(`in_progress`)인 활동만, 활동·날짜당 한 번. `types.reminder` 가 `false` 면 알림함에도 안 만든다. ~~그 날짜의 회차 기록이 이미 있으면 건너뜀~~ **그 주(월요일 시작 `TODO(기획)`)에 회차 기록이 이미 있으면 건너뜀** `[v0.3.10]`. 예정 시각을 60분 넘기면 그날은 건너뜀. ~~예정 시각이 방해 금지 시간 안이면 알림함에만 쌓고 푸시는 안 보냄~~. 분류를 꺼도 `reminders` 의 활동별 설정은 그대로 남고, 활동이 끝나거나 지워지면 보내지 않는다 (서버는 `reminders` 의 키를 지우지 않는다)
- Q&A 트리거 `notify_on_qa`: 내 카드에 내가 남긴 질문, 서로 차단한 사이는 알림 없음. `qa` 가 실제 테이블이 되면 붙임 (지금은 함수만 있음)

RLS: 본인 select, `read`만 update (컬럼 권한). 생성은 서버(트리거 + FastAPI). 30일 지난 건 cron 삭제. 앱은 모르는 `type`이 오면 일반 알림으로 표시. 알림이 가리키는 글이 없어져도 알림은 남김 → 앱이 "지금은 볼 수 없는 글이에요". 차단한 사람의 활동으로는 알림을 만들지 않음. 익명이라 문구에 닉네임 안 넣음.

### 1.5 notification_setting (재현)

| 컬럼 | 타입 |
|---|---|
| user_id | uuid PK |
| push_enabled | bool |
| types | jsonb — ~~유형별 on/off~~ **분류별 on/off** `[v0.3.10]`. 키 6개: `qa`(질문/답변 = new_question·answer), `recommend`(추천 경험 = related_found), `reach`(내 경험이 닿은 곳 = helpful·saved), `reminder`(진행 중 활동 리마인드), `draft`(미뤄둔 경험), `verification`(증빙). 값이 `false` 면 끔, 없는 키는 켬. 예전처럼 종류 이름(`"answer": false`)으로 끈 값도 서버가 계속 받는다 |
| quiet_start, quiet_end | time — ~~기본 22:00 / 08:00 (Asia/Seoul 고정)~~ 방해 금지 시간을 없애 서버가 안 읽는다. 칸은 남겨 둠 `[v0.3.10]` |
| reminders | jsonb — `{ experience_id: { days: [...], time: "21:00" } }`. `days` 는 요일 숫자 **0=일, 1=월 … 6=토** (JS `getDay()` 와 같음. 7 도 일요일로 받음), `time` 은 한국 시간 `HH:MM`. 리마인드를 끄려면 그 활동의 키를 지운다 `[v0.3.5]` |

RLS: 본인 전부. *v0.1의 `expo_push_token` 삭제 → 1.6으로.*

### 1.6 push_device — 기기별 푸시 토큰 (재현) [신규]

| 컬럼 | 타입 |
|---|---|
| user_id, device_id | uuid, text — 복합 PK |
| token | text — Expo push token |
| platform | text — ios / android |
| updated_at | timestamptz |

RLS: 본인 전부. 앱이 시작·포그라운드 복귀 시 upsert, 로그아웃 시 delete. 서버는 Expo가 `DeviceNotRegistered` 주면 삭제.

### 1.7 profile (소윤)

| 컬럼 | 타입 |
|---|---|
| user_id | uuid PK. 기본 `auth.uid()` |
| nickname | text, 필수, **2~10자**, **띄어쓰기·영문 대문자 불가** (1/2), **다른 사람과 같으면 안 됨** (앞뒤 공백·영문 대소문자만 다른 것도 같은 것으로 봄). 전화번호·이메일 모양이면 DB가 막음 (피그마 PRF-⑨, 기능명세서 POL-35). ~~2~12자~~ (12/26). **안 넣으면 자동으로 정해짐** (12/28 회의, 꾸밈말+명사 예: `포근한구름`, 다른 사람과 안 겹침. DB 기본값 `gen_nickname()`) |
| school | text, nullable, 40자. 남에게는 "서울 소재 대학"처럼 넓혀서 |
| major_field | text, nullable, 40자. 전공 계열 ("인문계열") `TODO(기획): 값 목록` |
| grade | text, nullable, 10자 `TODO(기획): 값 목록` |
| bio | text, nullable, 100자. 공개용 한 문장 (PRF-⑩) `TODO(기획): 길이` |
| show_school, show_major, show_grade, show_bio, show_qa | bool, **전부 기본 false** — 처음엔 다 비공개 (11/20) |
| default_visibility | text, nullable: `private` `anonymous` `profile`. 앞으로 쓰는 글의 공개 범위 (SET-02, 01/02). `null` = 기록마다 묻기(기본). 바꿔도 이미 쓴 글은 그대로. 남의 프로필 응답에는 안 나감 |
| school_verified | bool, 기본 false — 앱이 못 바꿈 |
| created_at, updated_at | timestamptz. `updated_at`은 트리거로 자동 |

RLS: 본인 전부(읽기·만들기·고치기·지우기). 단 `school_verified`·`user_id`는 컬럼 권한으로 막음. **남의 프로필은 FastAPI로만** (열 단위 공개라 RLS로 안 됨).

```js
// 가입 직후 (user_id 는 기본값). nickname 을 빼면 DB 가 자동으로 정함 (12/28 회의) → 돌려받아 화면에 보여 줌
supabase.from('profile').insert({}).select('nickname').single()
// 아주 드물게 두 사람이 같은 닉네임을 동시에 받으면 23505 profile_nickname_unique → 한 번 다시 보내면 됨
supabase.from('profile').update({ grade: '3학년', show_grade: true }).eq('user_id', me)
```

**닉네임이 막혔을 때** (12/26). 앱은 에러의 `code` 와 메시지 속 제약 이름으로 문구를 고른다. 제약 이름은 바꾸지 않는다 (바꾸면 미리 공지). DB 는 `007_soyun_profile_nickname.sql`

| 제약 이름 | Postgres `code` | 뜻 |
|---|---|---|
| `profile_nickname_length` | `23514` | 2~10자가 아님 |
| `profile_nickname_no_contact` | `23514` | 연락처 모양 |
| `profile_nickname_unique` | `23505` | 이미 있는 닉네임 |
| `profile_nickname_chars` | `23514` | 띄어쓰기나 영문 대문자가 있음 (지은 1/2, DB 는 `013_soyun_nickname_chars.sql`) `[1/2]` |

### 앱이 직접 접근하지 않는 테이블 — FastAPI만 읽고 씀

### 1.8 official_activity (소윤)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid | |
| name | text | 공식명 |
| organizer | text | nullable |
| ~~period~~ | ~~text~~ | **없앰 (11/20)** — 활동마다 한 줄. 기수는 기록의 `experience.official_period`(1~99)로 사용자가 고름 |
| aliases | text[] | 최대 3 |
| status | text | `pending` / `verified`. 검색엔 `verified`만 |
| created_by | uuid | |
| genre | text | 분야 9개 중 하나, nullable `[11/18]` |
| type | text | 유형 8개 중 하나(`기타` 01/02 추가), nullable `[11/18]` |
| url | text | 공식 페이지 주소, `https://` 만, nullable (01/02). 목록 CSV 의 `source_url`(링크 정상 O)에서. 활동 페이지 `activity.url` 로 나감 |
| ~~series_key~~ | ~~text~~ | **없앰 (11/20)** — 기수 줄이 없어져서 묶을 필요 없음 |
| ~~record_count~~ | ~~int~~ | 컬럼 없음 — 검색할 때 experience 를 셈. 5 미만이면 null |

검색은 FastAPI `/activities/search`로. 앱 직접 접근 없음. 목록은 소윤이 직접 넣음 (사용자 등록 없음, 11/18).

### 1.8a official_activity_org — 운영기관 (소윤, 11/29)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid | |
| activity_id | uuid | 공식 활동 |
| name | text | 2~40자. 예: 수원대학교. 같은 활동 안에서 띄어쓰기·대소문자 무시하고 하나만 |

예비창업패키지처럼 큰 사업 아래 학교·기관별 프로그램이 있는 활동만 줄이 있음. **같은 경험 묶음은 공식 활동 단위 그대로**이고, 운영기관은 남에게 보이는 라벨에만 씀. 목록은 CSV(`activity,org`)로 소윤이 넣음 (`scripts/import_activities.py`). 앱 직접 접근 없음.

### 1.9 qa, qa_curious (소윤) `[12/27]`

**앱은 직접 못 읽고 못 쓴다** — 쓰기는 `/qa*`, 읽기는 카드 상세 `qa[]`. DB 는 `008_soyun_qa.sql` (12/22 기능명세서 POL-12·QA-01~04)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid | |
| experience_id | uuid | 공개 카드만. 카드를 내려도 지우지 않음 → 다시 공개하면 돌아옴 (POL-17) |
| asker_id | uuid | **앱에 절대 안 내려줌**. 서버가 `is_mine`·익명 닉네임으로 바꿔서 줌 |
| question | text | 10~500자 (앞뒤 공백 빼고). ~~10~100자~~ |
| answer | text | nullable. 1~500자. 질문 하나에 카드 주인 답변 하나 |
| answered_at | timestamptz | 처음 답한 시각. 답변을 지우면 null |
| answer_edited_at | timestamptz | 답변을 고친 시각. 있으면 '수정됨' |
| created_at, updated_at | timestamptz | |
| ~~type~~ | | 질문 유형 없앰 (12/10) |
| ~~status~~ | | 14일 접기 없앰 (12/22). 답변이 있으면 `answered`, 없으면 `waiting` 으로 서버가 계산 |

`qa_curious(qa_id, user_id, created_at)` — 나도 궁금해요. pk `(qa_id, user_id)` 라 1인 1회.

알림 트리거: 새 질문 → 카드 주인 `new_question` (같은 카드·같은 날은 한 행, 재현 `notify_on_qa`), 첫 답변 → 질문자와 나도 궁금해요 누른 사람 `answer`. 답변을 고치면 다시 안 감. 차단 관계는 안 감.

*v0.1의 `helpful_count` 삭제 — 숫자 노출 여부 지은 확인 전까지 서버 집계만.* → 12/27: 피그마 QA-01 에 '👍 100' 이 있어 답변마다 수를 모두에게 보임 (`CardQa.helpful_count`)

~~답변 없이 14일 지나면 cron이 `status`를 `no_answer`로~~ → 12/22 삭제. 기간이 지나도 접지 않음

### 1.10 helpful_reason (소윤) `[12/27]`

작성자 답변의 도움이 됐어요 👍 + 이유 (POL-14·QA-01-③·QA-03). **카드 반응(1.11 reaction, EXP-02-⑥)과 다른 것.** 앱 접근 없음. DB 는 `009_soyun_helpful.sql`

| 컬럼 | 타입 |
|---|---|
| id, qa_id, user_id | uuid. `(qa_id, user_id)` 유니크 — **답변마다 1인 1회** (12/27 소윤 결정. POL-14 '1카드 1회'를 답변 단위로 읽음 `TODO(기획)`) |
| chip | text — 비슷한 상황에서 어떻게 판단할지 알게 됐어요 / 바로 해볼 수 있는 방법을 얻었어요 / 몰랐던 사정(인원·기간·비용 등)을 알게 됐어요 / 내 경험과 비교해볼 수 있었어요 / 기타 (12/10 라디오) |
| text | text. '기타'일 때만, 1~80자 필수. 다른 항목은 null |
| created_at | timestamptz |
| ~~experience_id, hidden_by_owner~~ | 카드는 qa 로 찾음. 숨기기 없음 (12/17) |

👍 수는 **모두에게** (피그마 QA-01 '👍 100'), 이유는 **카드 주인에게만** (VAL-01). 답변을 지우면 그 답변의 이유도 지움 (QA-04c). 새로 남기면 카드 주인에게 `helpful` 알림 (같은 카드·같은 날 한 행, 푸시 18시). 남긴 사람은 익명.

### 1.11 reaction (재현) `[수정 #1]`

| 컬럼 | 타입 |
|---|---|
| experience_id, user_id | uuid, 유니크 |
| chip | text — 도움이 됐어요 / 관련성이 부족해요 (프로토타입 EXP-02-⑥ 12/10) `[v0.3.13]`. 이 둘로 확정, 예전 나도 그랬어 / 나는 반대였어 / 다른 상황이었어 는 새로 안 받음 `[v0.3.17]`. 이미 남긴 예전 반응은 행이 남아 `my_reaction` 으로 내려갈 수 있음 (DB 제약은 다섯 그대로) |
| note | text, nullable. 1~80자 (`TODO(기획)`: 길이) `[v0.3.6]` |
| id | uuid, 유니크. 닿은 곳 목록에서 이유 하나를 가리키는 값 `[v0.3.18]` |
| helped_at | timestamptz, nullable. '도움이 됐어요'로 담은 시각. 다른 칩이면 null `[v0.3.18]` |
| reason_chip, reason_text, reason_at | 도움이 된 이유 (답변 👍 이유와 같은 다섯 칩, '기타'만 글 1~80자). '도움이 됐어요'일 때만 `[v0.3.18]` |
| created_at, updated_at | timestamptz `[v0.3.6]` |

작성자에게는 '도움이 됐어요' 개수만 보임 (`GET /cards/{id}` 의 `helpful_reactions`, 내 카드일 때만. EXP-02-⑥ 12/10, 임시 `[v0.3.15]`). 누가 남겼는지와 한 줄, 다른 칩은 안 보임. 그 밖에는 추천에만. **앱은 직접 못 읽고 못 씀** — 쓰기는 `POST /reactions`, 내 반응은 `GET /cards/{id}` 의 `my_reaction`. DB 는 `006_jaehyun_cards.sql` `[v0.3.6]`

### 1.11a saved_activity (재현) `[v0.3.15]`

| 컬럼 | 타입 |
|---|---|
| user_id, activity_id | uuid, 유니크. `activity_id` 는 `official_activity` |
| notify | bool. ACT-01a '새 경험이 생기면 알려드릴까요?' 좋아요 |
| notified_at | timestamptz, nullable. 마지막으로 알린 시각 |
| created_at | timestamptz |

활동 담기 (POL-28). **앱은 내 것 읽기만** (RLS), 쓰기는 `PUT`·`DELETE /activities/{id}/save`. 한도 없음 (POL-28, `[v0.3.16]` 에서 50개 제한을 뺌). DB 는 `012_jaehyun_saved_activity.sql`

### 1.12 block, report, write_restriction (소윤) `[12/27]`

앱 접근 없음. DB 는 `010_soyun_report.sql` (기능명세서 12/22 POL-16·QA-05·QA-05a·ADM-01·02)

- `block(user_id, blocked_id)` — 신고할 때 `block: true` 면 서버가 넣음. 서로 질문·답변이 안 보이고 상대 카드에 질문 못 함 (404)
- `report` — 질문·작성자 답변 신고
  | 컬럼 | 설명 |
  |---|---|
  | reporter_id | 신고한 사람. 쓴 사람·운영자 목록에 안 보임 |
  | qa_id, target | `question` / `answer`. qa_id 는 fk 아님 — 쓴 사람이 먼저 지워도 같은 글의 신고끼리 묶어서 처리 (12/27 재현 리뷰) |
  | writer_id | 쓴 사람 (질문자 / 카드 주인). 서버가 찾음 — 익명 질문자도 `qa_id` 로 신고 |
  | content | 신고 당시 글 |
  | reason, note | 부적절하거나 불쾌한 내용 / 연락처·개인정보 요구 / 홍보·광고 / 기타(note 1~80자 필수) |
  | status | `pending` → `deleted` / `restored`. `(reporter_id, qa_id, target)` 유니크 |
  | resolved_at, resolved_by, resolved_reason | 처리 시각·운영자 이름·삭제 사유 |
- `write_restriction(user_id, strikes, restricted_until, lifted_by, lifted_at)` — 인정된 신고 수·글쓰기 제한

**운영자 (대시보드는 나중, 12/27)** — Supabase SQL Editor 에서만 부를 수 있음 (앱·서버 키 ✕)
- `select * from admin_report_queue` — 검토할 신고 (신고된 글·카드 활동명·같은 글 신고 수·`qa_exists`(false 면 쓴 사람이 이미 지움). 신고한 사람은 안 보임)
- `select admin_delete_report('신고id', '홍보·광고', '이름')` — 같은 글의 검토 중 신고를 다 닫고 글을 지움 (답변이면 도움 이유도. 신고 뒤 지우고 새로 쓴 답변은 남김). 쓴 사람이 먼저 지웠어도 신고를 닫고 1회 셈. 쓴 사람 인정된 신고 +1 (같은 글은 1회), 3회면 7일 제한. 알림: 신고한 사람 `report_deleted`, 쓴 사람 `content_deleted` (+`write_restricted`)
- `select admin_restore_report('신고id', '이름')` — 다시 보임, 신고한 사람 `report_restored`
- `select admin_lift_restriction('사용자id', '이름')` — 0회로, `restriction_lifted`
- 7일이 지나 제한이 끝나면 서버의 1분 작업이 0회로 풀고 `restriction_lifted` 알림을 만듦 `[v0.3.12]` (재현 12/28). 끝난 뒤 1분 안에 본인이 먼저 글을 쓰면 그때 풀리고 알림은 안 감

### 1.13 Storage

- ~~`photos/{user_id}/{experience_id}/…` — 앱이 직접 업로드~~ → **MVP 제외 (12/1)**. `experience.photos` 칸은 남겨 둠 (빈 배열)
- `evidence/{user_id}/…` — 나중에

---

## 2부. FastAPI 엔드포인트

베이스 URL `https://api.<도메인>/v1`. 전부 `Authorization: Bearer <supabase jwt>`.

### 기록 (소윤)

#### GET /activities/search?q=
2자 이상(띄어쓰기 빼고), 최대 5건, `verified`만. 별칭·띄어쓰기·대소문자 무시. 앞부분이 맞는 것 먼저. **초성**(`ㅊㅇㅂㄹㅎ`, 입력 중인 `취ㅇ`)으로도 찾음 `[11/18]`. 2자 미만이면 에러 대신 빈 목록.
검색에는 활동 이름만 나옴. 기수는 활동을 고른 다음 **추가 선택창**에서 1~99 중 고르고(선택), `experience.official_period`에 저장 (11/20, 명금 화면 확인)
```json
{ "items": [ { "id": "uuid", "name": "...", "organizer": "...", "record_count": 12 | null,
               "genre": "행사 운영" | null, "type": "대외활동" | null } ] }
```
`record_count`는 그 활동에 연결된 기록 수 (기수 상관없이). 5 미만이면 null. ~~`period`, `periods`~~ 없앰 (11/20)
항목에 `"has_orgs": true | false` 추가 (11/29) — true 면 앱이 운영기관 칸을 띄우고 아래 목록에서 고르게 함
**12/7 회의로 운영기관을 뺌 → `has_orgs` 는 늘 `false`.** 칸은 호환 규칙 때문에 남김. 목록과 아래 API 는 지우지 않고 보관

#### GET /activities/{id}/orgs — 운영기관 목록 (11/29)
```json
{ "items": [ { "id": "uuid", "name": "수원대학교" } ] }
```
고른 값은 앱이 `experience.official_org_id`에 직접 저장. 학교명 숨김은 `experience.show_org = false`.

#### ~~POST /activities/suggest-genre~~ — 분야 추천, 후순위 (12/1)
공식 활동을 고르면 앱이 검색 결과의 `genre`·`type`으로 분야·유형을 미리 채움 (서버 호출 없음). 공식 활동이 없을 때 AI 추천은 나중에 (11/29 코드는 커밋 31eacf0)

#### ~~POST /activities~~ — 없앰 (11/18)
~~새 공식 활동 등록. `pending`으로 저장, 내 기록에만 연결.~~
피그마 REC-01: 활동명은 자유 입력(필수), 공식 활동 찾기는 선택. 목록에 없으면 활동명만 쓰고 넘어감. 공식 목록은 소윤이 직접 넣음.

#### POST /summarize — 정리 확인
```json
{ "experience_id": "uuid" }
```
```json
{
  "suggested_chips": { "did": ["..."], "situation": ["..."], "emotion": ["..."] },
  "already_selected": ["..."],
  "follow_up": ["...", "..."]
}
```
5초 초과·실패 → 503 `AI_UNAVAILABLE`. `follow_up` 답은 **어디에 저장하는지 미정** (지은 확인).

#### POST /flow-summary — 흐름 요약
```json
{ "experience_id": "uuid" }
```
```json
{ "summary": "..." | null, "log_count": 4 }
```

### 공개 (소윤)

#### POST /publish/preview — 미리보기. **DB 변경 없음**
```json
{ "experience_id": "uuid", "visibility": "anonymous" }
```
```json
{
  "preview": { ...PublicCard 형태... },
  "mask_suggestions": [
    { "field": "place", "original": "학생회관 302호", "suggested": "교내 행사장", "reason": "건물명" },
    { "field": "official_period", "original": "13기", "suggested": null, "reason": "기수" }
  ],
  "pii_warnings": [ { "field": "one_liner", "pattern": "email" }, { "field": "did_notes", "chip": "부스 운영", "pattern": "phone" } ],
  "preview_hash": "..."
}
```
- `pii_warnings` 검사 칸: `activity_name`·`role`·`place`·`one_liner`, 보강글(`did_notes`·`situation_notes`, `chip` = 어느 칩의 보강), **직접 입력 칩 글자**(`custom_chips`·`situation_chips`, `chip` = 그 칩 글자, 01/02 B-26)
- 11/29 실제 동작: 가림 제안은 **기수**(있으면 늘)와 **글 속 학교 이름**(`activity_name`·`role`·`place`·`one_liner` → "경기 소재 대학", reason `"학교 이름"`). 건물·팀 단어 안내는 3주차(익명 처리 ③)
- 직책 넓히기·기간 숨김·학교명 숨김은 제안이 아니라 **볼 때마다** 정해짐 (0번 "흐리기"). `preview`는 제안을 다 받아들이고 흐리기까지 적용한 모습
- `visibility: "profile"` 인데 학교 인증이 없으면 403 `PROFILE_VERIFICATION_REQUIRED` (미리보기부터)
- 남의 경험·없는 경험은 404 `NOT_FOUND`

#### POST /publish/confirm — 확정
```json
{ "experience_id": "uuid", "visibility": "anonymous", "mask_decisions": { "place": "accept", "role": "keep" }, "accept_questions": true, "preview_hash": "..." }
```
- `accept_questions`: 질문 받기 스위치. 생략하면 true (기능명세서 PUB-01-②) `[수정 #4]`
- `mask_decisions`에 없는 제안은 받아들인 것으로 봄 (가리는 쪽이 안전)
- 서버가 익명 규칙 **재검사**. 결과가 preview와 다르면 409 `PUBLISH_PREVIEW_STALE` + `error.details` 에 새 preview (미리보기와 같은 모양)
- 응답: `{ "experience_id", "visibility", "published_at", "accept_questions", "masked": ["official_period"] }`
- 통과하면 `published_snapshot`·`masked`·`visibility`·`published_at` 갱신, 임베딩 웹훅 트리거
- 멱등키는 안 함 (11/09). 앱은 재진입 시 서버 상태로 화면을 그림
- `profile`로 올릴 때 `school_verified = false`면 403 `PROFILE_VERIFICATION_REQUIRED`

#### POST /publish/settings — 공개 후 설정 변경 `[수정 #4]`
```json
{ "experience_id": "uuid", "accept_questions": false }
```
공개된 카드만. 질문 받기 ON/OFF (기능명세서 POL-12). 끄면 새 질문만 막고 기존 Q&A는 그대로.

#### POST /publish/unpublish — 하향
```json
{ "experience_id": "uuid" }
```
preview 없이 바로 `private`. 카드·Q&A 비노출. Q&A 데이터 보존 여부는 지은 확인. 스냅샷은 남겨 둠 (뷰가 안 보여 줌). 응답 `{ "experience_id", "visibility": "private" }`

#### GET /publish/status/{experience_id} — "다시 공개할까요?" 판단 (11/29)
```json
{ "experience_id": "uuid", "visibility": "anonymous", "published_at": "..." | null, "accept_questions": true, "changed_since_publish": true }
```
지금 원본으로 스냅샷을 다시 만들어(가린 칸은 공개본 값 그대로) 공개본과 비교. 다르면 앱이 "다시 공개할까요?" → 미리보기부터 다시

#### POST /pii-check — 연락처 감지
```json
{ "text": "..." }
```
```json
{ "found": [ { "type": "phone" | "email" | "sns", "span": [12, 25] } ], "cleaned": "연락처를 지운 글" }
```
정규식. LLM 안 씀.
- 전화번호는 한국 번호 모양만 (휴대폰·지역번호·070·050x·15xx/16xx/18xx, +82). 학번·계좌 같은 긴 숫자는 안 잡음 (12/7 회의)
- `cleaned` 추가 (12/16): 찾은 연락처를 지우고 띄어쓰기를 정리한 글. 연락처가 없으면 `text` 그대로. 앱은 "지우고 보낼까요?" → 수락하면 `cleaned` 를 입력창에 다시 넣고, 사용자가 보고 보낸다. 보낼 때 서버가 다시 검사

### 탐색·카드 (재현) [신규 대부분] `[수정 #1]`

#### GET /cards?genre=&role_filter=&cursor=
**공개 카드 목록.** 탐색 탭 두 번째 흐름 — v0.1에 없던 것.
```json
{ "items": [ PublicCard, ... ], "next_cursor": "..." | null }
```
- `experience_public` 뷰에서. 차단·본인 제외 (차단은 FastAPI 쿼리에서 요청자 id로 거름) `[수정 #2]`
- `role_filter`: `same` / `different` — 내 최근 경험 역할 기준
- cursor 방식, 20개씩
- 구현 `[v0.3.6]`: 최신 공개 순(`published_at` 내림차순). `next_cursor` 는 받은 값을 그대로 다음 요청에 넣는 문자열이고 null 이면 끝. `genre` 는 분야 이름 그대로(`개발·IT`), 목록 밖의 값은 빈 결과. `role_filter` 의 "내 최근 경험" = 가장 최근에 만든 기록, 같은 역할 = 띄어쓰기·대소문자만 무시한 글자 일치 (`TODO(기획)`, `/related` 와 같은 기준). 내 기록이 없으면 `same` 은 빈 목록, `different` 는 전부. 잘못된 `role_filter`·`cursor`·20자 넘는 `genre` → 400 `VALIDATION_FAILED` (`details.field`)

#### GET /cards/{experience_id}
**카드 상세** — 카드 + Q&A + 도움 이유 한 번에.
```json
{
  "card": PublicCard,
  "detail": { "situation_chips": [...], "emotion_chips": [...], "conditions": {...}, "did_notes": {...}, "flow_summary": "..." | null },
  "qa": [ CardQa ],
  "my_reaction": "..." | null
}
```
비공개·차단이면 404 `NOT_FOUND`.
- 위 `qa[]`에 `status` 추가 `[수정 #3]`
- 구현 `[v0.3.6]`: 내 카드도 열 수 있다 (`card.is_mine = true` → 앱이 '내 카드예요', 기능명세서 EXP-02-⑦). `card.accept_questions = false` 면 앱이 '질문 남기기'를 비활성으로
- `detail` 에 추가 `[v0.3.6]`: `situation_notes`, `status`, `type`, `period_start`, `period_end`, `place`. 전부 공개 스냅샷의 값(가려진 것). `flow_summary` 는 스냅샷에 아직 없어 늘 null
- 응답에 `my_reaction_note` 추가 (내가 남긴 한 줄, 없으면 null) `[v0.3.6]`
- 응답에 `my_help_reason` (`{chip, text}` | null, 내가 남긴 '도움이 됐어요' 이유), `helped_at` (내가 담은 시각 | null) 추가 `[v0.3.18]`
- 응답에 `helpful_reactions` 추가 `[v0.3.15]`: 내 카드면 '도움이 됐어요' 반응 수 (차단 관계인 사람 것은 안 셈), 남의 카드면 null
- `qa[]`: 나와 차단 관계인 질문자의 것은 빠진다. `qa` 테이블이 아직 임시라 `status` 는 답이 있으면 `answered`, 없으면 `waiting` 만 나오고 `helpful_reasons` 는 빈 목록 — 소윤 Q&A 가 들어오면 맞춘다 `[v0.3.6]`
- `qa[]` 모양·정렬은 아래 Q&A 의 `CardQa` (소윤 12/27). 나도 궁금해요 많은 순 → 최신순, 카드 주인이 보면 답변 기다리는 질문 먼저. **`type` 은 뺌** (12/22 명세에서 질문 유형 없어짐), `no_answer` 는 안 나옴 `[12/27]`

#### GET /activities/{id}/page?group=&cursor= — 활동 페이지 `[v0.3.15 신규]` (재현, 기능명세서 19장 ACT-01)
```json
{
  "activity": { "id": "uuid", "name": "...", "organizer": "..." | null, "genre": "..." | null, "type": "..." | null, "url": "https://..." | null, "experience_count": 12 | null },
  "few": false, "saved": false, "notify": false,
  "reviews": { "items": [ PublicCard ], "total": 7, "next_cursor": null } | null,
  "qa":      { "items": [ CardQa + { "experience_id": "uuid" } ], "total": 3, "next_cursor": null } | null,
  "similar": [ { "id", "name", "organizer", "genre", "type", "experience_count" } ]
}
```
- 후기(`reviews`) = 그 활동을 공식 활동으로 고른 공개 카드. 내 카드와 차단 관계는 뺌 (`/cards` 와 같음). 순서는 **내 기록과 칩이 많이 겹치는 순, 같으면 최신 공개 순** `[v0.3.18]` (POL-38, 01/01 지은: 칩끼리만 비교). 견주는 칩은 한 일과 상황, 내 쪽은 내 기록 전체. 내 기록이 없으면 최신 공개 순. ~~최신 공개 순 (임시)~~
- `qa` = 그 카드들에 달린 Q&A. '나도 궁금해요' 많은 순, 같으면 최신순 (ACT-01-⑤, POL-12) `[v0.3.16]`. 숨김 규칙은 카드 상세와 같음 (차단, 검토 중인 신고)
- `group`: 없거나 `all` 이면 두 묶음을 2개씩 (`next_cursor` 는 늘 null). `reviews` / `qa` 면 그 묶음만 20개씩 + `next_cursor`, 다른 묶음은 null (`/search` 와 같은 방식)
- `experience_count` 는 공개된 기록만 세고 5개 미만이면 null
- `url` = 공식 페이지 주소 (01/02 소윤). null 이면 "공식 페이지 보기" 숨김. 카드의 `official_activity.id` 로 이 페이지에 옴 (B-21)
- **`few` 가 true (공개 기록 5개 미만) 면 `reviews`·`qa` 는 `group` 과 상관없이 null** `[v0.3.16]` (ACT-01a-①, POL-18: 경험이 적은 활동은 모아 보여주지 않음). 대신 `similar` 에 같은 분야의 공식 활동을 공개 경험이 많은 순으로 최대 5개 (ACT-01a-③ '비슷한 활동'). `few` 가 false 면 `similar` 는 빈 목록. 앱은 ACT-01a '아직 이 활동의 경험이 적어요, 알려드릴까요?'
- `saved`·`notify`: 내가 담았는지, 새 경험 알림을 켰는지
- 없는 활동, 공식(verified)이 아닌 활동 → 404
- 경로(POL-30)는 어떤 데이터로 만드는지 미결이라 없음. 비용·사전 지식 칸도 없음 (하영 명세_차이 B-09)

#### PUT /activities/{id}/save · DELETE /activities/{id}/save — 활동 담기 `[v0.3.15 신규]` (POL-28)
```json
{ "notify": false }
```
- 본문은 없어도 됨 (`notify` 기본 false). 이미 담았으면 `notify` 만 바뀜. ACT-01a 의 '알려드릴까요? 좋아요' = `notify: true` 로 담기
- 응답 `{ "activity_id": "uuid", "saved": true, "notify": false }`. DELETE 는 `saved: false`
- 한도 없음 (POL-28) `[v0.3.16]`. 없는 활동 → 404

#### GET /activities/by-genre?genre= — 분야로 둘러보기 `[v0.3.16 신규]` (EXP-03-⑥)
- 응답 `{ "items": [ { "id", "name", "organizer", "genre", "type", "experience_count" } ] }`. 그 분야(`official_activity.genre` 글자 일치)의 공식 활동, 공개 경험이 많은 순, 최대 50개. 없는 분야는 빈 목록

#### GET /activities/saved — 담은 활동 `[v0.3.15 신규]` (보관소 '담은 활동')
- 응답 `{ "items": [ { "id", "name", "organizer", "genre", "type", "experience_count", "notify", "saved_at" } ] }`. 최근에 담은 순, 전부 (페이지 없음)

#### GET /search?q=&group=&cursor= — 찾아보기 검색 `[v0.3.7 신규]`
**탐색 › 찾아보기 (EXP-03a, 기능명세서 19장 POL-29).** 사용자가 친 글자 그대로 찾는다. 뜻이 비슷한 것은 찾지 않는다 (지은 12/17, MVP).
```json
{
  "activities": { "items": [ { "id": "uuid", "name": "예비창업패키지", "organizer": "...", "genre": "...", "type": "..." | null,
                               "experience_count": 12 | null, "matches": [ Match ] } ], "total": 2, "next_cursor": null } | null,
  "content":    { "items": [ { "card": PublicCard, "matches": [ Match ] } ], "total": 3, "next_cursor": null } | null,
  "qa":         { "items": [ { "id": "uuid", "experience_id": "uuid", "activity_name": "...", "question": "...", "answer": "..." | null,
                               "status": "waiting" | "answered", "is_mine": false, "answer_hidden": false, "matches": [ Match ] } ], "total": 1, "next_cursor": null } | null
}
```
`Match` = `{ "field": "one_liner", "key": null, "text": "예비 창업자로서 …", "start": 0, "end": 5 }` — 걸린 곳. 앱이 `text` 의 `start`~`end` 를 굵게 칠한다.
- `field`: 내용 일치는 `activity_name` `role` `genre` `did_chips` `custom_chips` `situation_chips` `one_liner` `did_notes` `situation_notes`, 공식 활동은 `name`, Q&A 는 `question` `answer`. 칩이면 `text` 가 그 칩, 보강글이면 `key` 가 어느 칩의 보강인지
- `start`·`end` 는 원래 글 기준 위치 (끝은 안 포함). **유니코드 글자 단위**라 JS 에서는 `Array.from(text)` 로 나눠서 자른다. 띄어쓰기를 무시하고 맞추므로 걸린 곳에 띄어쓰기가 들어 있을 수 있다 ("예비창업" → "예비 창업")
- 한 칸에 여러 번 걸리면 여러 개. 공식 활동이 별칭으로만 걸리면 `matches` 는 빈 목록
- 맞추는 규칙: 띄어쓰기·대소문자 무시, 검색어에 초성(ㄱ~ㅎ)이 있으면 초성끼리 (`/activities/search` 와 같음). 2글자 미만이면 세 묶음 다 빈 결과, 40자 초과는 400
- `group`: 없거나 `all` 이면 세 묶음을 3개씩 (`total` 은 전체 개수, `next_cursor` 는 늘 null). `activities` / `content` / `qa` 면 그 묶음만 20개씩 + `next_cursor`, 나머지 묶음은 null. '더보기'는 `group` 을 바꿔 처음부터 부른다
- `suggestions` `[v0.3.16]`: `group` 없이 불렀고 세 묶음이 모두 0개일 때 글자가 비슷한 공식 활동 최대 3개 (EXP-03b-② '혹시 이 활동인가요?'). 항목은 `activities.items` 와 같은 모양이고 `matches` 는 빈 목록. 그 밖에는 빈 목록. 초성 검색에는 안 줌. 닮음 기준(pg_trgm 0.3)은 임시
- 순서: 공식 활동은 앞부분 일치 → 비슷한 정도. 내용 일치는 걸린 칸의 무게(활동명·역할·한 일·직접 입력 칩 > 상황 칩·한 줄·보강글 > 분야) → 앞부분 일치 → 걸린 칸 수 → 최신 공개. Q&A 는 질문에서 걸린 것 먼저, 그다음 최신. 인기·조회수 순 없음 (POL-23)
- 찾는 곳은 **공개 스냅샷**(가림 처리가 끝난 값)뿐이다. 역할은 흐린 뒤 카드에 보이는 값으로 찾는다 — 넓힌 직책이 보이는 카드는 원래 직책으로 안 걸린다. 기간·장소·학교명·감정 칩·AI 태그는 찾지 않는다
- 내 카드, 나와 차단 관계인 사람의 카드·Q&A 질문자는 뺀다 (`/cards` 와 같음). `experience_count` 는 공개된 기록만 세고 5개 미만이면 null (앱: '경험이 아직 적어요')
- 명세의 '역할 수'는 주지 않는다 — 역할이 자유 입력이라 묶는 기준이 없다 (`TODO(기획)`, 19.1 역할 정규화)
- Q&A 의 `status` 는 답 유무로만. 검토 중인 신고는 카드 상세와 같게 숨긴다 `[v0.3.12]`: 내가 신고한 질문과 카드 주인이 신고한 질문은 결과에서 빠지고, 내가 신고한 답변은 `answer` 가 null, `answer_hidden` 이 true 로 온다 (그 답변의 글자로는 안 걸림). 검토가 끝나 되살아나면 다시 보인다
- 잘못된 `group`·`cursor`, `group=all` 에 `cursor` → 400 `VALIDATION_FAILED` (`details.field`). 검색어는 서버 로그에 남기지 않는다
- 최근 검색어는 앱이 기기에 저장한다 (POL-29). 서버 API 없음

#### POST /related — 관련 경험 (재현)
```json
{ "question_id": "uuid", "filter": "all" | "same_role" | "different_role" | "genre:{장르}", "cursor": "..." | null, "limit": 10 }
```
- 역할 필터(`same_role`·`different_role`)는 기능명세서 12/17 에서 화면에서 빠짐 (EXP-01d-③, 자유 입력이라 같은 역할을 묶을 수 없음). 값은 계속 받지만 앱은 `all` 과 `genre:` 만 쓰면 됨 `[v0.3.16]`
```json
{ "items": [ { "card": PublicCard, "reason": "..." | null } ], "next_cursor": "..." | null }
```
- **관련 경험 더보기 (EXP-01d, 기능명세서 12/10)** `[v0.3.8]`: `cursor`·`limit` 은 선택. 안 보내면 지금처럼 앞에서 10개. `next_cursor` 가 null 이 아니면 그 값을 `cursor` 에 그대로 넣어 다음 장을 받는다 (스크롤로 더 불러오기). `limit` 은 1~30. 한 질문의 관련 경험 전체는 **최대 30개** (LLM 이 후보 30개 중 관련 있는 것만 골라 순서를 매김). 필터는 EXP-01 과 같다. 잘못된 `cursor`·`limit` → 400 `VALIDATION_FAILED` (`details.field`)
- 더보기는 첫 계산 때 캐시한 목록을 나눠 줄 뿐이라 LLM 을 다시 부르지 않는다. 카드가 비공개·삭제돼 다시 계산되면 한 장이 겹치거나 빠질 수 있다 (앱은 `experience_id` 로 겹친 것만 빼면 됨)
- 임베딩 유사도 후보 → **LLM 재정렬 유지** + `reason` 생성. `reason`은 nullable
- 임계값 밑이면 `items: []`
- 더 적어보기(`write_more`) 질문은 관련 경험이 없음 → 400 `VALIDATION_FAILED` (`details.field = "question_id"`) `[v0.3.2]`
- **처음 열 때 계산하고 캐시** (`related_cache`). 읽을 때 비공개·차단·본인 카드는 매번 다시 거름
- **0개 결과는 오래 저장하지 않는다** `[v0.3.11]` (12/27 하영님 지적: 카드가 생겨도 그 질문은 계속 0개로 나옴). 후보가 없어서 0개면 저장하지 않고 열 때마다 다시 찾는다 (LLM 을 안 부름). LLM 이 후보를 다 빼서 0개면 1시간만 저장한다. 그래서 `notify_on_related` 를 안 켠 질문도 카드가 생긴 뒤 다시 열면 붙는다. 응답 모양은 그대로
- **다시 계산** `[v0.3.1]` (지은 11/14): ① 결과 0개였고 사용자가 `notify_on_related` 를 켠 질문 → 새 공개 카드가 생기면 재계산, 붙으면 `related_new` 켜고 하루 한 번 09:00 `related_found` 알림 ② 카드가 비공개·삭제되면 그 카드를 담고 있던 캐시 재계산 ③ 질문 재생성 시 캐시 삭제
- 후보는 `match_public_cards(query_embedding, me)` (임베딩 코사인, 임계값 0.35 — 실제 데이터로 조정). 차단·본인 제외는 서버가 요청자 id 로
- ~~페이지 없음 — 최대 10개로 끝 (v0.1의 `next_cursor` 삭제)~~ → 더보기로 `next_cursor` 다시 추가 `[v0.3.8]`

#### PUT /cards/{experience_id}/help · DELETE /cards/{experience_id}/help — 도움이 됐어요 = 담기 `[v0.3.18 신규]` (기획 23장 POL-36, EXP-02-⑥)
카드의 '도움이 됐어요'는 반응이면서 담기다. 담기 = `reaction` 의 '도움이 됐어요' 한 줄 (담기 표를 따로 두지 않는다).
- `PUT`: 반응을 '도움이 됐어요'로 남기고 담는다. 이미 담았으면 처음 담은 시각과 이유를 그대로 둔다. 응답 `{ "experience_id": "uuid", "helped": true, "helped_at": "…", "reason": {chip, text} | null }`
- `DELETE`: 반응, 담기, 이유를 한 번에 지운다. 담지 않았어도 200. 응답 `{ "experience_id": "uuid", "helped": false, "helped_at": null, "reason": null }`
- 안 보이는 카드(없음·비공개·차단) → 404. 내 카드 → 400 (`details.field = "experience_id"`)
- `POST /reactions` 로 '도움이 됐어요'를 보내도 같은 동작 (담김). '관련성이 부족해요'로 바꾸면 담기와 이유가 지워진다
- 예전에 남긴 '도움이 됐어요' 반응도 담은 것으로 친다 (담은 시각 = 반응을 남긴 시각)

#### POST /cards/{experience_id}/help/reason — 도움이 된 이유 `[v0.3.18 신규]` (QA-03a)
```json
{ "chip": "바로 해볼 수 있는 방법을 얻었어요", "text": null }
```
- `chip` 은 답변 👍 이유와 같은 다섯 개 (POL-14), `text` 는 '기타'일 때만 1~80자 필수, 그 밖에는 null
- 먼저 '도움이 됐어요'를 눌러야 한다. 안 눌렀으면 400 `VALIDATION_FAILED` (`details.field = "help"`). 한 번만 — 두 번째는 409 `HELPFUL_ALREADY_SENT`. 고치려면 취소하고 다시 누른다
- 응답은 `PUT /cards/{id}/help` 와 같은 모양
- 이유는 카드 주인에게만 보인다 (`GET /reach`). 누가 남겼는지는 안 보인다. Q&A 답변의 👍 이유(`helpful_reason`, 소윤)와는 다른 것

#### GET /cards/helped?cursor= — 도움이 된 경험 (내가 담은 카드) `[v0.3.18 신규]` (ARC-03)
```json
{ "items": [ { "card": PublicCard, "helped_at": "…", "reason": {chip, text} | null } ], "next_cursor": "…" | null }
```
최근에 누른 순, 20개씩. 비공개로 내려간 카드와 차단 관계는 뺀다 (다시 공개되면 다시 보임).

#### GET /reach?experience_id=&cursor= — 내 경험이 닿은 곳 `[v0.3.18 신규]` (VAL-01, EXP-02a)
```json
{ "helped_count": 9, "question_count": 4, "frequent": ["바로 해볼 수 있는 방법을 얻었어요"],
  "reasons": [ { "id": "uuid", "experience_id": "uuid", "activity_name": "…", "chip": "…", "text": "…" | null, "created_at": "…" } ],
  "next_cursor": "…" | null }
```
- `experience_id` 가 없으면 내 카드 전체, 있으면 그 카드만. 남의 카드나 없는 카드 → 404
- `helped_count` = '도움이 됐어요'를 누른 사람 수 (= 담긴 횟수, 01/01 지은). `question_count` = 받은 질문 수
- `reasons` = 남긴 이유, 최신순 20개씩. **누가 남겼는지는 내려주지 않는다.** 이유 없이 누르기만 한 것은 개수에만 들어간다
- `frequent` = 자주 나온 이유 칩, 많은 순 최대 3개. 이유가 3개 이상일 때만 (그 밖에는 빈 목록). '기타'는 뺀다
- 나와 차단 관계인 사람의 것은 개수와 이유에서 뺀다. 지금 공개 중이 아닌 내 카드의 것도 센다 (내 기록이라서)

#### POST /reactions
```json
{ "experience_id": "uuid", "chip": "도움이 됐어요", "note": "..." | null }
```
같은 카드 다시 보내면 교체. 작성자 알림 없음 (작성자는 카드 상세에서 '도움이 됐어요' 개수만 봄).
- 응답 `{ "experience_id": "uuid", "chip": "...", "note": "..." | null }` `[v0.3.6]`
- `chip` 이 둘 밖이거나 (예전 셋 포함 `[v0.3.17]`) `note` 가 80자 초과 → 400 `VALIDATION_FAILED` (`details.field`). 안 보이는 카드(없음·비공개·차단) → 404. 내 카드 → 400 (`details.field = "experience_id"`, `TODO(기획)`: 내 카드 반응 허용 여부) `[v0.3.6]`

### Q&A (소윤) `[12/27]`

피그마 "⑥ Q&A·작성자 답변 [제안 12/17]", 기능명세서 12/22 POL-12·QA-01~04. 게스트 보기(POL-33)는 로그인 작업 때. 신고·차단(QA-05)은 다음.

**CardQa** — 카드 상세 `qa[]` 하나, 아래 API 응답이 같은 모양
```json
{
  "id": "uuid", "question": "...", "answer": "..." | null, "answer_hidden": false,
  "status": "waiting" | "answered",
  "created_at": "2026-12-27T08:00:00+00:00", "answered_at": "..." | null, "answer_edited": false,
  "asker_nickname": "부지런한 펭귄", "is_mine": false,
  "curious_count": 3, "i_curious": true,
  "i_helpful": false, "helpful_count": 12,
  "helpful_reasons": [ { "chip": "기타", "text": "실수한 팀원을 대하는 기준이 생겼어요" } ]
}
```
- `asker_nickname`: 사람마다 고정 (카드가 달라도 같음), 저장하지 않고 서버가 계산. 앱은 동물로 기본 이미지를 고름. 프로필 닉네임과 별개 (POL-35)
- `answer_hidden`: 내가 신고해 검토 중인 답변이면 true, `answer` 는 null (QA-05-③) `[12/27]`
- `answer_edited`: true 면 '수정됨'. `created_at`·`answered_at` 을 '3일 전'/'2026.11.24' 로 바꾸는 건 앱
- '작성자 답변'·'나' 배지, 질문 남기기 버튼은 `card.is_mine`·`card.accept_questions` 로
- `i_helpful`: 내가 이 답변에 👍를 남겼는지. `helpful_count`: 👍 수, **모두에게** (피그마 QA-01). `helpful_reasons`: **카드 주인에게만** — 남에게는 `[]` (12/27). 주인과 차단 관계인 사람이 남긴 것은 수·이유에서 빠짐

| API | 누가 | 규칙 | 응답 |
|---|---|---|---|
| `POST /qa` `{experience_id, question}` | 남의 공개 카드 | 질문 받기 ON. ~~하루 5·카드당 3~~ 제한 없음 (12/28) | `CardQa` |
| `PATCH /qa/{id}` `{question}` | 질문자 | 답변이 달리기 전까지 (12/22) | `CardQa` |
| `DELETE /qa/{id}` | 질문자 | 답변이 달리기 전까지. 나도 궁금해요도 같이 지워짐 | `{ "id": "uuid", "deleted": true }` |
| `POST /qa/{id}/answer` `{answer}` | 카드 주인 | 1~500자. 이미 있으면 고친 것 → `answer_edited: true`, 알림 다시 안 감 | `CardQa` |
| `DELETE /qa/{id}/answer` | 카드 주인 | 질문·나도 궁금해요는 남고 `waiting` 으로. 다시 답하면 첫 답변처럼 알림 | `CardQa` |
| `POST`·`DELETE /qa/{id}/curious` | 남 | 내 질문·내 카드는 안 됨. 여러 번 보내도 같음. 누르면 답변 알림도 받음 | `{ "qa_id": "uuid", "curious_count": 1, "i_curious": true }` |

에러
| 상황 | 응답 |
|---|---|
| 글자 수 | 400 `VALIDATION_FAILED`, `details = {field: "question" \| "answer", min, max}` |
| 연락처 | 400 `VALIDATION_FAILED`, `details = {field, pii: [{type, span}]}` (`/pii-check` 의 `found` 와 같은 모양) |
| ~~하루 5개 / 카드당 3개~~ | ~~429 `QA_DAILY_LIMIT` / `QA_PER_CARD_LIMIT`~~ → 12/28 회의로 제한 없앰. `TODO(기획)`: 악용 막는 규칙은 나중에 |
| 질문 받기 OFF | 403 `FORBIDDEN` |
| 내 카드에 질문, 내 질문·내 카드에 나도 궁금해요 | 400 `VALIDATION_FAILED`, `details.field` (`experience_id` / `qa_id`) |
| 답변 달린 질문 고치기·지우기 | 403 `FORBIDDEN` |
| 없음·비공개·차단 관계·권한 없음 | 404 `NOT_FOUND` (있는지 티 안 나게) |

~~`POST /qa` 의 `type`~~ (12/10 삭제). ~~답변 500자·24시간 내 수정 `TODO(기획)`~~ → 12/17 피그마 QA-04a·b 로 확정: 1~500자, 언제든 수정, '수정됨'

#### POST /qa/{id}/helpful — 도움이 됐어요 👍 + 이유 `[12/27]`
```json
{ "chip": "비슷한 상황에서 어떻게 판단할지 알게 됐어요", "text": null }
```
- 응답 `{ "qa_id": "uuid", "i_helpful": true }`. 답변마다 1인 1회, 취소·숨기기 없음
- 카드 주인은 못 남김, 답변 없는 질문도 안 됨 → 400 `VALIDATION_FAILED` (`details.field = "qa_id"`). 질문자·열람자는 됨
- 목록 밖 chip → 400 (`field: chip`). '기타'인데 글 없음·80자 초과 → 400 (`field: text`). 다른 항목에 보낸 글은 버림
- 이미 남김 → 409 `HELPFUL_ALREADY_SENT`. 안 보이는 질문 → 404

#### POST /reports — 신고하기 (QA-05) `[12/27]`
```json
{ "qa_id": "uuid", "target": "question" | "answer", "reason": "홍보·광고", "note": null, "block": false }
```
- 응답 `{ "qa_id": "uuid", "target": "question", "blocked": false }`. 같은 글을 다시 신고해도 같은 응답 (한 건만 남음)
- 바로 신고한 사람 화면에서 숨김 (카드 상세 `qa[]`): 질문은 목록에서 빠지고, 답변은 `answer: null`·`answer_hidden: true`. 카드 주인이 질문을 신고하면 검토 동안 모두에게 숨김 [제안]. 복구되면 다시 보임
- 신고한 사람에게 `report_received` 알림. 쓴 사람에게는 접수 단계에서 안 알림
- 내 질문·내 답변, 답변 없는 질문의 답변 → 400 `VALIDATION_FAILED` (`field: qa_id`). 사유 밖 → `field: reason`. '기타'인데 note 없음·80자 초과 → `field: note`. 안 보이는 질문 → 404
- 카드·사용자 신고는 없음 (QA-05 는 질문·답변만). 차단 풀기 없음 (명세 없음)

#### GET /reports/{id} — 글 삭제 안내 (QA-05a) `[12/27]`
`content_deleted` 알림의 `payload.report_id` 로 연다. **삭제된 내 글만** — 남·신고한 사람·검토 중이면 404
```json
{ "report_id": "uuid", "target": "question", "content": "지워진 글", "reason": "홍보·광고", "strikes": 1, "restricted_until": null }
```
누가 신고했는지는 안 줌. `restricted_until` 이 있으면 글쓰기 제한 중 (그때까지 `POST /qa`·`POST /qa/{id}/answer` 는 403 `WRITE_RESTRICTED`, 질문 고치기는 됨)

### 질문·분석 (재현) `[v0.3.1]`

#### 질문 생성 — 앱이 부르지 않음. 서버 웹훅 (결정됨 11/10)
~~**호출 주체 결정 필요**~~ → **서버**. 흐름:
1. `experience` INSERT → Supabase DB 웹훅 → `POST /v1/internal/experience-saved` (헤더 `X-Webhook-Secret`, 값은 Vault). 재전송 없는 웹훅이라 서버가 5분마다 `question_batch` 없는 경험을 찾아 보충(sweep)
2. 서버가 `question_batch` 를 `pending` 으로 만들고 백그라운드 생성. **앱은 `question_batch.status` 를 읽어 "준비 중" 표시**
3. 성공 → `done`, `question` 행 4개 (1.3 질문 개수) `[v0.3.2]`. 실패 → `failed` + `failure_reason` (`connection` 이면 앱이 "다시 시도" 버튼 → `/questions/retry`, `model` 이면 안내만)

~~#### POST /questions — 생성~~ 삭제. 앱이 부르는 건 아래 둘.

#### POST /questions/regenerate
```json
{ "experience_id": "uuid" }
```
```json
{ "batch_id": "uuid", "generation": 2, "status": "pending" }   // 202. 결과는 question_batch · question 테이블에서
```
`[v0.3.2]` **횟수**: 기록당 **24시간에 1회** + 더 적어보기에 답할 때마다 1회 추가 (`trigger='user'` 만 셈). 서버 계산: 지난 24시간의 재생성 수 < 1 + 지난 24시간에 답한 더 적어보기 수. 초과 → 429 `QUESTION_REGEN_LIMIT`. 남의 경험 → 404. ~~하루 1회 (KST 자정 기준)~~

**결과**: 이전에 보여준 질문(`question_batch.shown_texts` 전체 + 지금 남아 있는 질문)과 겹치지 않는 질문만 새로 만든다. 담은(`saved`) 질문과 답한 더 적어보기는 남기고 나머지 삭제, 지워진 질문의 `related_cache` 도 삭제. 겹치지 않는 질문이 하나도 없으면 **아무것도 지우지 않고** `question_batch.no_new = true` → 앱이 "새로 만들 질문이 없어요". ~~같은 입력 해시면 LLM 안 부르고 이전 결과 복사~~

`TODO(기획)`: 기록을 고치면 자동 재생성할지 (현재는 버튼만) · 새 질문이 4개보다 적게 나오면 새 것만 보여줄지 · `no_new` 로 끝난 시도도 횟수에 세는지 (지금은 셈) · 답으로 생긴 1회가 언제까지 유효한지 (지금은 답한 뒤 24시간)

#### POST /questions/retry
```json
{ "experience_id": "uuid" }
```
마지막 batch 가 `failed` + `connection` 일 때만. 재생성 횟수에 안 셈. 그 외 상태면 400 `VALIDATION_FAILED` (`details.status`, `details.failure_reason`).

#### POST /questions/{id}/answer — 더 적어보기 답 저장 `[v0.3.2 신규]`
```json
{ "text": "1~80자" }
```
```json
{ "id": "uuid", "answered_at": "..." }
```
`type = 'write_more'` 인 내 질문만. 남의 질문·없는 질문 → 404. 다른 종류의 질문, 글자 수 위반, 이미 다른 글로 답한 질문 → 400 `VALIDATION_FAILED` (`details.field`). 같은 글로 다시 보내면 그대로 200 (재전송 대비). 저장만 하고 질문을 자동으로 다시 만들지 않는다 — 재생성 1회가 생기고, 사용자가 버튼을 누르면 답이 입력에 들어간다. "다음에"는 서버 호출 없음 (질문은 그대로 남음).

#### POST /analysis
```json
{ "force": false }
```
```json
{
  "locked": false, "record_count": 5,
  "patterns": [ { "id": "uuid", "text": "...", "evidence": [ { "experience_id": "uuid", "activity_name": "...", "log_id": null, "log_date": null } ], "feedback": null, "edited_text": null, "reask": null, "reask_new_count": null } ],
  "criteria": { "private": "…요." | null, "public": "…요." | null, "retry_left": 3, "feedback": "yes" | "edit" | "later" | null, "edited_private": "..." | null, "edited_public": "..." | null, "reask": false },
  "saved_questions": [ ... ],
  "last_updated": "...", "has_new_records": false, "reask_count": 0
}
```
기록 3개 미만 → `locked: true`. qa·reaction 안 읽음.

`[재현 11/15 구현하면서 채움]`
- 기록 수 = 경험 + 회차 기록. `locked: true` 면 `patterns: []`, `last_updated: null`, `has_new_records: false`
- `evidence` 는 2개 이상. 회차 기록이 근거면 `log_id`·`log_date`("2026-10-20") 가 채워지고, 경험이 근거면 둘 다 `null` (추가 필드). 지워진 기록은 근거에서 빠지고, 근거가 2개 미만이 된 패턴은 안 내려감
- `edited_text`: 사용자가 고친 문장 (추가 필드). 화면에는 이걸 보여주고, `text` 는 AI 가 낸 원래 문장 그대로
- `patterns` 는 0개일 수 있음 (반복되는 게 없으면 억지로 안 만듦)
- 처음 부르면 바로 계산. 그 뒤로는 저장된 결과를 주고, 기록이 바뀌었으면 `has_new_records: true`. 다시 계산은 `force: true` 이고 기록이 바뀌었을 때만

`[v0.3.3]` 기능명세서 15장 (11/16 분석 응답 처리)
- `patterns` 는 **근거 수 많은 순으로 최대 5개**. 근거 수가 같으면 먼저 만든 것이 앞. 화면은 처음 3개, 더보기로 5개 — 3개에서 자르는 것은 앱
- `feedback: "later"` 인 패턴이 '확인 중'. 다시 분석해도 문장이 남고, 다른 패턴 뒤로 밀려 5개 한도에 자리가 남을 때만 내려감 (안 내려가도 상태는 남음)
- `reask` (추가 필드): 다시 묻는 카드면 값이 있고 응답 버튼 4개를 다시 띄움. 응답을 보내면 `null` 로 돌아감
  - `"more_evidence"`: 확인 중이던 패턴의 근거가 늘었음 → '기록이 늘었어요. 다시 확인해볼까요?'. 이때는 다른 패턴과 같이 근거 수 순위에 들어옴
  - `"repeated"`: 아니에요였던 패턴이 새 기록에서 또 보임 → '새 기록 N개에서도 이런 선택이 보여요', N = `reask_new_count` (추가 필드). 이때 `feedback` 은 `null`
- `reask_count` (추가 필드): 내려준 패턴 가운데 `reask` 가 있는 수 → 홈 분석 요약 '다시 확인할 패턴이 N개 있어요'. `locked` 면 0
- 다시 분석(`force`)은 하나뿐이고 확인 중·숨긴 패턴까지 전체를 다시 봄. 남긴 패턴의 근거도 이때 다시 세서 새 기록이 붙음. 패턴별 업데이트는 없음
- 아니에요 패턴을 다시 보여주는 조건: 전체 기록 5개 이상 + 아니에요 뒤에 쓴 기록 1개 이상에 같은 내용이 있음. 패턴마다 한 번만. `TODO(기획)`: "기록 5개 이후"를 전체 기록 수로, "더 반복"을 새 기록 1개 이상으로 읽었음. "근거가 늘었다"는 다시 분석할 때 새 기록이 그 패턴의 근거로 붙은 것으로 읽었음
- `criteria` `[v0.3.14]`: 선택 기준 문장 (ANA-01-④, 임시 기준 12/28). `private` 는 보이는 패턴들을 묶은 나만 보기 문장, `public` 은 같은 내용을 무엇을 보고 고르는지의 말로 다시 쓴 공개용 문장 (PRD 7.1 톤 5번). 각 60자 이내, "~요." 로 끝남. 보이는 패턴이 2개 미만이거나 모델이 기준을 못 찾으면 둘 다 null, 공개용만 null 일 수도 있음. 분석이 새로 계산된 뒤 처음 읽을 때 한 번 만들고 그 뒤로는 저장된 것을 줌. 만들다 실패해도 분석은 200 으로 나가고 문장만 null. `retry_left` 는 오늘 새 문장을 더 받을 수 있는 횟수. 공개용 문장은 내보내기의 '공개용 분석 문장'(EXP-DT-②)에 쓰임. 그 밖에 어디에 공개되는지는 명세에 없어 서버는 만들어 주기만 함 (`TODO(기획)`). `feedback`·`edited_*`·`reask` 는 아래 `POST /analysis/criteria/feedback` `[v0.3.16]`. 응답한 문장(`feedback` 이 null 이 아님)은 다시 분석해도 새로 만들지 않고 남김. 보관소 '내 분석'은 앱이 `analysis_run.criteria` 를 직접 읽어 `feedback in ('yes','edit')` 인 것만 보여 주면 됨
- 모델 입력 `[v0.3.16]`: 기록(칩·한 줄·보강글), 회차 기록에 더해 **본인이 답한 질문**을 넣음 (POL-07, POL-11, 14.1). 더 적어보기 답은 그 기록에, '이미 해봤어요'로 이은 질문과 남긴 답(`done_answer`)은 이어 둔 기록에 붙여 보냄. 그래서 답을 남기거나 질문을 이으면 `has_new_records` 가 켜짐. 담기만 한 질문은 `saved_questions` 로만 주고 모델에는 안 넣음. Q&A·반응은 읽지 않음
- `saved_questions`: 담은 질문. `question` 테이블 컬럼 그대로 (`id, experience_id, source_activity_name, type, axis, text, source, memo, is_done, done_dismissed, linked_experience_id, related_new, created_at`)
- LLM 실패 → 503 `AI_UNAVAILABLE`, `details.reason` = `connection` | `model`. 저장된 결과는 그대로

#### POST /analysis/criteria/feedback `[v0.3.16]`
선택 기준 문장의 응답 버튼 (ANA-01-④, 15장). 아니에요는 아래 `/retry`.
```json
{ "feedback": "yes" | "edit" | "later", "edited_private": "..." | null, "edited_public": "..." | null }
```
- 응답 `{ "criteria": { ... } }` (`POST /analysis` 의 `criteria` 와 같은 모양)
- `yes`·`edit`: 문장을 남김 (보관소 '내 분석'). `edit` 는 두 문장 가운데 보낸 것만 바꾸고 각 1~60자 (ANA-01b-① 와 같게). 원래 문장(`private`·`public`)은 그대로 두고 고친 문장은 `edited_*` 에 — 화면은 고친 문장을 먼저 보여 주면 됨
- `later`: 문장을 그대로 두고, 다시 분석했을 때 보이는 패턴의 근거 수 합이 응답할 때보다 늘었으면 `reask: true` (15장 '근거가 늘었으면 다시 제안'). 응답하면 꺼짐
- 문장이 아직 없으면 404. `/retry` (아니에요)를 부르면 응답과 고친 문장은 지워짐

#### POST /analysis/criteria/retry `[v0.3.14]`
선택 기준 문장에 '아니에요' → 새 문장 (기능명세서 15장: 하루 3회). 본문 없음.
- 응답 `{ "criteria": { "private": "..." | null, "public": "..." | null, "retry_left": 2 } }`
- 지금 문장은 다시 안 나오게 막는 목록에 넣는다. 새 문장을 못 찾으면 둘 다 null 이고 횟수는 센다
- 하루(한국 시간) 3회 초과 → 429 `ANALYSIS_CRITERIA_LIMIT` (`details.limit`). 분석이 아직 없으면 404. LLM 실패 → 503 `AI_UNAVAILABLE` (횟수에 안 셈)

#### POST /analysis/feedback
```json
{ "pattern_id": "uuid", "feedback": "yes" | "edit" | "no" | "later", "edited_text": "..." }
```
```json
{ "pattern": { "id": "uuid", "text": "...", "evidence": [ ... ], "feedback": "edit", "edited_text": "...", "hidden": false } }
```
`[재현 11/15 구현하면서 채움]`
- `edit` 는 `edited_text` 1~60자 필수 (기능명세서 ANA-01b-①), 없으면 400 `VALIDATION_FAILED`. 다른 값일 땐 `edited_text` 를 무시하고 전에 고친 문장은 남김
- `no` → `hidden: true`, 목록에서 바로 빠지고 다시 분석해도 닮은 문장을 안 만듦. 다른 값으로 다시 보내면 풀림
- ~~`yes`·`edit` 패턴은 다시 분석해도 남고, 피드백 없음·`later` 는 새 결과로 바뀜~~ → `yes`·`edit`·`later` 패턴은 다시 분석해도 남고, 피드백 없는 패턴만 새 결과로 바뀜 (**동작 변경**: `later` 가 남음) `[v0.3.3]`
- 다시 묻는 카드(`reask`)에 응답하면 `reask`·`reask_new_count` 가 `null` 이 됨. `reask: "repeated"` 였던 패턴에 또 `no` 를 보내면 영구 제외 (다시 안 보여줌). 응답의 `pattern` 에도 `reask`·`reask_new_count` 가 들어감 `[v0.3.3]`
- 내 패턴이 아니거나 없으면 404 `NOT_FOUND`

### 프로필 (소윤)

#### GET /profiles/{user_id} — 남의 프로필
```json
{ "nickname": "...", "school": "서울 소재 대학", "grade": null, "cards": [ PublicCard ], "qa_visible": false }
```
- 비공개 항목은 **키 자체를 뺌** (`major_field` 없음). 미입력은 `null`
- 차단 관계 → 404 `NOT_FOUND`
- `cards`는 `visibility = 'profile'`인 것만

### 알림 (재현)

~~#### GET /notifications?cursor=~~ 삭제 `[v0.3.1]` — 결정됨: **앱이 `notification` 테이블을 Supabase 에서 직접 읽음** (cursor = created_at). 묶음은 `grouped_key`·`count` 컬럼으로 이미 한 행이라 서버 가공 불필요. 서버 엔드포인트는 내부용(`/internal/*`)만.

~~`POST /push/devices`, `DELETE /push/devices/{device_id}`~~ 삭제 — 푸시 토큰 등록·삭제는 FastAPI 엔드포인트 없음 — 앱이 `push_device` 테이블에 직접 (1.6). `[수정 #7]`

---

## 3. FastAPI 백그라운드

- 경험 공개 확정 시 임베딩 생성 — `experience` UPDATE 중 `published_at`·`visibility` 가 바뀔 때만 DB 웹훅 → `POST /v1/internal/experience-published`. 비공개로 내릴 때도 같은 주소 (서버가 `visibility` 보고 분기: 비공개면 그 카드를 담은 `related_cache` 재계산). 웹훅 재전송이 없어 서버 sweep 이 `visibility <> 'private' and embedding is null` 을 보충 `[v0.3.1]`
- 공개된 경험 삭제 시 — `experience` DELETE 중 지워진 행이 공개(`visibility <> 'private'`)였을 때만 DB 웹훅 → 같은 주소 `POST /v1/internal/experience-published`, `type: "DELETE"`. Supabase 기본 모양 그대로라 `record` 는 `null`, 서버는 `old_record.id` 만 읽는다. 처리는 비공개 내림과 같음 (그 카드를 담은 `related_cache` 재계산). 웹훅이 빠져도 조회할 때 사라진 카드는 걸러지고 다시 계산됨 `[v0.3.1]`
- 새 공개 카드 → ~~`saved = true`인 질문들~~ **`notify_on_related` 가 켜진 질문**과 매칭 → `related_new` 켬 → **매일 09:00 KST** 사용자당 `related_found` 알림 하나 (경험 수는 질문 여러 개에 맞아도 한 번만 셈, 내 경험이 내 질문에 맞는 건 제외) `[v0.3.1]`
- ~~방해 금지(22~08)에 쌓인 알림 → 08:00 에 하나로 묶어 푸시~~ 없앰 `[v0.3.10]`. 내 경험이 닿은 곳은 18:00 에 푸시. 예전 구현: 1분마다 `push_checked_at is null` 인 알림을 보고, 그 사람의 방해 금지 시간이면 그대로 두고 아니면 보냄 (그래서 묶음 푸시는 08:00~08:01 사이). 사용자가 방해 금지 시간을 바꿨으면 그 시간 기준 `[v0.3.4]`
- 5분마다 sweep: `question_batch` 없는 경험 → 질문 생성 `[v0.3.1]`
- 리마인드 푸시 cron (Asia/Seoul 기준). 구현: 1분마다 `notification_setting.reminders` 를 보고 차례가 된 활동에 `reminder` 알림을 만든다 `[v0.3.5]`
- 30일 지난 알림 삭제, 14일 미답변 Q&A를 `no_answer`로 변경 (삭제 안 함) `[수정 #3]`
- Expo 전송 결과 `DeviceNotRegistered` → 토큰 삭제
- *v0.1의 "임시저장 2일째 알림" 삭제 — 앱 로컬 알림으로*

---

## 4. 결정됨 (11/09)

- ~~LLM 재정렬 뺄지~~ → **유지**
- ~~PDF 서버 vs 앱~~ → **앱 (expo-print)**. `/export` 삭제
- ~~임베딩 어디서~~ → **FastAPI 웹훅**
- ~~사진 업로드 방식~~ → **앱이 Storage 직접**
- ~~임시저장 위치~~ → **폰 로컬**
- ~~멱등키~~ → **안 함**
- ~~시간대~~ → **Asia/Seoul 고정, 후순위**
- ~~에러 코드~~ → 0번 목록

## 5. 아직 결정 필요

| 항목 | 누가 |
|---|---|
| ~~`/questions` 호출 주체 (앱 vs 서버 웹훅)~~ → 서버 웹훅 + sweep | 재현 `[v0.3.1]` |
| ~~`/notifications` 앱 직접 vs 서버 경유~~ → 앱 직접 | 재현 `[v0.3.1]` |
| 기록을 고치면 질문 자동 재생성할지, 재생성 "하루 1회"가 "기록할 때마다 1회"로 바뀔지 | 지은 `[v0.3.1]` |
| 알림 종류별 기본값, 진행 중 활동 만들 때 리마인드 자동 on (일 21:00?) | 지은 `[v0.3.1]` |
| ~~분석 "아니에요"의 범위(비슷한 패턴도 막는지), "나중에"는 언제 다시~~ → 기능명세서 15장으로 정해짐. 남은 것: "기록 5개 이후"·"더 반복"·"근거가 늘었다"의 정확한 기준 (POST /analysis 의 `TODO(기획)`) | 지은 `[v0.3.3]` |
| 선택 기준 문장(`criteria`): 나만 보기/공개용 문장, 아니에요 → 새 문장 하루 3회. 공개용 문장이 어디에 공개되는지 (이슈 #16, 다음 PR) | 지은·재현 `[v0.3.3]` |
| ~~초성 검색 — pg_trgm으로 안 되면~~ → 초성 함수로 넣음 (11/18) | 소윤 |
| 개수 제한을 DB 트리거로도 걸지 (앱 체크 + 서버 체크 외에) | 소윤 |
| `follow_up` 답변 저장 위치 | 지은 |
| 더 적어보기 답 저장 위치 — 지금은 `question.answer` (임시). `follow_up` 과 같은 문제 `[v0.3.2]` | 지은 |
| 질문 글자 수 40자 (PRD 7.2 제안 수치) 확정 여부 `[v0.3.2]` | 지은 |
| 한 일을 "~말고"·"~대신"으로 바꾸는 질문이 금지 13(한 일을 빼는 가정)에 걸리는지 `[v0.3.2]` | 지은 |
| 재생성: 새 질문이 4개 미만일 때, `no_new` 가 횟수에 드는지, 답으로 생긴 1회의 유효 기간 `[v0.3.2]` | 지은 |
| 공개 → 비공개 시 Q&A 데이터 보존 | 지은 |
| ~~`helpful_count` 화면 노출~~ → 피그마 QA-01 기준 보임 (12/27) | 지은 |
| ~~회차 기록 감정 칩 개수~~ → 1개 (11/16 피그마 기준) | 지은 |
| ~~helpful_reason 유니크 단위 (카드 vs Q&A)~~ → 카드당 1번 확정 (POL-14) | 지은 `[수정 #9]` |
| 다른 폰 이어쓰기 필요 여부 | 지은 |
| Q&A 답변 500자·24시간 수정 규칙 출처 | 지은 `[수정 #8]` |
| 14일 미답변 Q&A의 비슷한 경험 추천 표시 방식 | 지은 `[수정 #3]` |

## 변경 이력

- 1/2 (소윤) — Q&A 질문 수 제한 없앰 (12/28 회의). `QA_DAILY_LIMIT`·`QA_PER_CARD_LIMIT` 는 안 나옴(코드만 남김). 1.7 닉네임에 띄어쓰기·영문 대문자 불가 `profile_nickname_chars` (지은 1/2, `013`). `010` 알림 종류 교체는 이미 신고 종류가 있으면 건너뜀 (012 의 `activity_new` 를 안 지우게)
- 01/02 (소윤) — 01/02 기획 회의 (하영 `mobile/docs/팀_질문.md` 4장). 1.2 회차에 `did_chips`·`custom_chips`, 감정 0~2개 선택. 유형 `기타` (기록·공식 활동). 기록 `id` 를 앱이 보내도 됨. 1.8 `official_activity.url` → 활동 페이지 `activity.url`. PublicCard `official_activity.id`. 1.7 `profile.default_visibility`. 공개 미리보기 연락처 검사에 직접 입력 칩. DB 는 `015_soyun_0102_record.sql`
- 01/02 (소윤) — 1.7 닉네임 자동 생성: 앱이 `nickname` 없이 insert 하면 DB 가 꾸밈말+명사(2,500가지, 다 쓰이면 숫자 2자리)로 정함. 넣으면 그 값. DB 는 `016_soyun_nickname_default.sql`

- v0.3.18 (01/02, 재현) — 도움이 됐어요 = 담기 (기획 23장 POL-36·38, 이슈 #66): `PUT`·`DELETE /cards/{id}/help`, `POST /cards/{id}/help/reason`, `GET /cards/helped`, `GET /reach` 신규. 카드 상세에 `my_help_reason`·`helped_at`. 1.11 `reaction` 에 `id`·`helped_at`·`reason_chip`·`reason_text`·`reason_at` (`db/014`). 알림 `saved` 는 저녁 6시 한 건 "오늘 N명에게 내 경험이 도움이 됐어요". 활동 페이지 후기 순서를 내 기록과 칩이 겹치는 순으로
- v0.3.17 (12/28, 재현) — 반응 칩을 두 개로 확정, 예전 셋은 새로 안 받음 (이슈 #59)
- v0.3.16 (12/28, 재현) — 노션 기능명세서와 다시 맞춤 (이슈 #57). 활동 담기 한도 없앰 (POL-28, 에러 `ACTIVITY_SAVE_LIMIT` 삭제. v0.3.15 에서 같은 날 넣었고 쓰는 곳이 없음). 활동 페이지: Q&A 는 '나도 궁금해요' 많은 순, 공개 기록 5개 미만이면 `reviews`·`qa` null + `similar` (ACT-01a). `GET /activities/by-genre` 신설 (EXP-03-⑥). `GET /search` 에 `suggestions` (EXP-03b-②). 선택 기준 문장 응답 `POST /analysis/criteria/feedback`, `criteria` 에 `feedback`·`edited_private`·`edited_public`·`reask`. 분석 모델 입력에 본인이 답한 질문. DB 는 안 바뀜
- v0.3.15 (12/28, 재현) — 활동 페이지 `GET /activities/{id}/page`, 활동 담기 `PUT`·`DELETE /activities/{id}/save`, `GET /activities/saved` 신설 (19장 ACT-01·ACT-01a, POL-28). 1.11a `saved_activity`, 알림 종류 `activity_new`, 에러 `ACTIVITY_SAVE_LIMIT`. `GET /cards/{id}` 에 `helpful_reactions` (내 카드의 '도움이 됐어요' 수). 기준은 임시값이고 지은님 확인 전. DB 는 `012_jaehyun_saved_activity.sql`
- v0.3.14 (12/28, 재현) — 분석의 선택 기준 문장 (ANA-01-④): `criteria.private`·`public` 을 실제로 채움, `criteria.retry_left` 추가, `POST /analysis/criteria/retry` 신설, 에러 `ANALYSIS_CRITERIA_LIMIT`. 기준은 임시값이고 지은님 확인 전. 분석 프롬프트는 v3 (#53). DB 는 안 바뀜
- v0.3.13 (12/28, 재현) — 1.3 `question.done_answer` 추가 ('이미 해봤어요' 답, 앱이 직접 씀, 80자). 1.11 반응 칩에 '도움이 됐어요'·'관련성이 부족해요' 추가 (예전 셋도 받음). 둘 다 임시값이고 지은님 확인 전. DB 는 `011_jaehyun_done_answer_reaction.sql`
- v0.3.12 (12/28, 재현) — `GET /search` 의 Q&A 가 검토 중인 신고를 카드 상세처럼 숨김, 항목에 `answer_hidden` 추가. 글쓰기 제한 7일이 끝나면 `restriction_lifted` 알림 (1분 작업). DB 는 안 바뀜
- 12/27 (소윤) — 신고·차단·글쓰기 제한 구현. 0번 `WRITE_RESTRICTED`. 1.4 알림 종류 6개(분류 `moderation`). 1.12 `report`·`write_restriction`·운영자 SQL 함수. `POST /reports` 모양 바꿈(`target_type`·`target_id` → `qa_id`·`target`), `GET /reports/{id}` 신설. `CardQa.answer_hidden`. DB 는 `010_soyun_report.sql`
- 12/27 (소윤) — 도움이 된 이유 구현. 1.10 `helpful_reason` 을 답변(`qa_id`) 단위 1인 1회로, 칩 5개(12/10 라디오)·'기타'만 글, `experience_id`·`hidden_by_owner` 뺌. `POST /qa/{id}/helpful` 응답·에러. `CardQa` 에 `i_helpful`·`helpful_count`(모두), `helpful_reasons` 는 주인만. 답변 삭제 시 이유도 지움. DB 는 `009_soyun_helpful.sql`
- 12/27 (소윤) — 카드 Q&A 실제 구현 (기능명세서 12/22, 피그마 QA-04 12/17). 1.9 `qa` 에서 `type`·`status` 빼고 `answer_edited_at`·`updated_at`, 질문 10~500자·답변 1~500자, `qa_curious` 신설, 알림 트리거 붙임. 2부 Q&A 를 `CardQa` 모양 + API 7개 + 에러 표로 다시 씀 (`PATCH`·`DELETE /qa/{id}`, `DELETE /qa/{id}/answer`, `POST`·`DELETE /qa/{id}/curious` 신설). 카드 상세 `qa[]` 가 `CardQa` (`type` 뺌, 정렬 바뀜). DB 는 `008_soyun_qa.sql`
- v0.3.11 (12/27) — `POST /related` 의 0개 결과를 기한 없이 저장하지 않음 (후보 없음은 저장 안 함, LLM 이 다 뺀 것은 1시간). 응답 모양·DB 는 안 바뀜
- 12/26 (소윤) — 1.7 닉네임 2~10자·중복 금지 (기능명세서 POL-35). 막혔을 때 제약 이름 3개 표. DB 는 `007_soyun_profile_nickname.sql`. 응답 모양을 바꾸진 않고, `/activities/search`·`/pii-check`·`/publish/*` 5개에 응답 모델을 붙여 앱 타입(app-types)에 나오게 함 (하영 12/26 요청)
- v0.3.10 (12/22 main 에 머지, 11/27 작성) — 알림을 11/24 회의·기능명세서 16장에 맞춤 (이슈 #22). 방해 금지 시간과 아침 묶음 푸시 없앰, `notification_setting.types` 를 6가지 분류로, 내 경험이 닿은 곳(`helpful`·`saved`) 푸시는 18:00, 리마인드는 그 주에 회차 기록이 있으면 건너뜀, 푸시에 `collapseId`·`tag`. DB 는 안 바뀜
- v0.3.9 (12/22) — FastAPI 기본 입력 검사도 400 `VALIDATION_FAILED` (`details.fields`), `GET /search` 응답 모양 (하영님 요청)
- v0.3.8 (12/19) — 관련 경험 더보기 EXP-01d: `POST /related` 에 `cursor`·`limit`, 응답에 `next_cursor` (재현)
- v0.3.7 (12/17) — `GET /search` 신설 (재현, 기능명세서 19장 POL-29 찾아보기). 친 글자 그대로 찾고 걸린 곳(`matches`)을 내려줌. 뜻 검색은 MVP 에서 뺌 (지은 12/17)
- 12/1 (소윤) — 사진 Storage MVP 제외. `/activities/suggest-genre` 후순위로 뺌 (공식 활동 분야는 앱이 검색 결과로 채움)
- 12/1 (소윤) — 흐리기 기준 확정: 5개 미만, 공개된 기록만 셈, 넓힌 직책은 분야별 "○○ 담당". '정부 지원 사업' 카테고리는 안 넣음
- 11/29 (소윤) — 지은 "익명 경험 공개 방식": `official_activity_org`(1.8a), `experience.official_org_id`·`show_org`, 검색에 `has_orgs`, `GET /activities/{id}/orgs`. PublicCard 흐리기 칸(`period_*`, `blurred`, `official_activity.org`·`period`), 스냅샷 v2. `/publish/preview`·`confirm`·`unpublish`·`settings` 실제 동작 적음, `/publish/status`·`/activities/suggest-genre` 신설. 공개 칸만 바뀔 땐 `updated_at` 안 올림
- 12/1 (재현) — PublicCard 의 기수는 `official_activity.period` 하나로. v0.3.6 에서 넣은 맨 바깥 `official_period` 는 뺌 (12/1 에 main 에 들어간 뒤 앱이 쓰기 전에 정리)
- v0.3.6 (11/23) — 탐색·카드·반응 구현 기준 (재현). PublicCard 에 `official_period`. `GET /cards` 정렬·cursor·필터 기준, `GET /cards/{id}` 의 `detail` 칸 추가·`my_reaction_note`·내 카드 열기, `POST /reactions` 응답과 에러. `reaction` 에 시각 칸, 앱 직접 접근 없음. DB 는 `006_jaehyun_cards.sql`
- v0.3.5 (11/23) — 알림 나머지 (이슈 #18). 09:00 `related_found`, 리마인드, `reminders.days` 요일 숫자 정의, `question.related_notified_at` (DB 는 `005` 에 추가)
- v0.3.4 (11/22) — 알림 구현 기준 갱신 (이슈 #18). `notification.push_checked_at`, DB 함수 `notification_add`, Q&A 트리거 함수 수정(같은 날 두 번째 질문에서 유니크 충돌), 푸시 `data`·문구, 끈 종류는 푸시만 안 보냄. DB 는 `005_jaehyun_notification.sql`. 관련 경험 09:00 알림과 리마인드는 다음 커밋
- v0.3.3 (11/22) — 분석 응답 처리 11/16 기획 변경 반영 (기능명세서 15장, 이슈 #16). `POST /analysis` 패턴을 근거 수 순으로, `reask`·`reask_new_count`·`reask_count` 추가. `later` 는 다시 분석해도 남음('확인 중'), `no` 는 조건이 맞으면 한 번 다시 보여주고 또 `no` 면 영구 제외. `analysis_pattern` 컬럼 6개 추가. DB 는 `004_jaehyun_analysis_1116.sql`. `criteria`(선택 기준 문장)는 다음 PR
- 11/20 (소윤) — `profile` 글자 수 확정, `bio`·`show_bio` 추가, 공개 기본값 전부 false, 닉네임에 연락처 금지(1.7). `published_snapshot` 모양·`masked` 형식 확정(1.1). `experience_public` 실제 뷰로 바꾸고 `visibility` 칸 추가
- 11/20 (소윤) — 기수: 공식 활동 목록에서 빼고(`period`·`series_key`·검색 `periods` 없앰) 기록에 `official_period`(1~99, 선택)로. 공개 카드에도 들어가고 미리보기에서 가리기 제안
- 11/18 (소윤) — 공식 활동: 검색은 `verified`만 + 초성, 기수 묶음(`periods`)·분야·유형 응답에 추가. `POST /activities` 없앰 (사용자 등록 없음). `official_activity`에 `genre`·`type`·`series_key`
- v0.3.2 (11/17) — 질문 생성 11/14 기획 변경 반영 (PRD 7.2·7.2.1, 기능명세서 14.1). 질문 4개 고정, `question.type` 에 `write_more`(더 적어보기) 추가, `axis` 에 `decision`·`gap_*` 추가, `question.answer`·`answered_at`, `question_batch.no_new`·`shown_texts`, `POST /questions/{id}/answer` 신설, 재생성 24시간 1회 + 답 1개당 1회, 입력 해시 재사용 삭제, `/related` 는 더 적어보기 400. DB 는 `003_jaehyun_question_1114.sql`
- v0.3.1 (11/14) — 재현 섹션 구현 기준 갱신. 1.3 `question` 컬럼 추가(`source_activity_name` `axis` `done_experience_id` `done_dismissed` `notify_on_related` `related_new`, `experience_id` nullable), 질문 2~4개. 1.3a `question_batch`·1.3b `related_cache`/`analysis_*` 신규. 1.4 `notification` 에 `count` `pushed_at`, 묶음 유니크. `/questions` 삭제 → 서버 웹훅 + `/questions/retry`. `GET /notifications` 삭제(앱 직접). `/related` 재계산 규칙. 3장 웹훅 주소·sweep·09:00 알림 (지은 11/14 답 반영)
- v0.3 (11/14) — 소윤 검토 반영. 탐색·카드·반응 담당 재현으로 통일. 차단 필터를 뷰 → FastAPI 쿼리로. 14일 미답변 Q&A 삭제 → `qa.status = no_answer`로 접기 (POL-12). `/publish/confirm`에 `accept_questions` 추가, `/publish/settings` 신설. `updated_at` 트리거 자동 갱신 명시. `experience_log` 저장 시 본인 경험 확인. `/push/devices` 두 개 삭제 (앱 직접). helpful_reason 유니크 (experience_id, user_id) 확정 (POL-14). 답변 500자·24시간 규칙 `TODO(기획)`
- v0.2 (11/09) — 앱·서버 경계 원칙 반영. 앱 직접 접근을 내 데이터로 제한, 앱이 못 바꾸는 컬럼 명시. `draft_step` 삭제, `published_at` 추가, `push_device` 테이블 신설, `helpful_count` 삭제. 탐색 목록 `/cards`·카드 상세 `/cards/{id}`·`/activities/*`·`/qa/*`·`/reactions`·`/reports`·`/profiles/{id}`·`/push/devices` 신설. `/publish` → preview/confirm/unpublish 분리. `/export` 삭제. 에러 코드 14개·형식·호환 규칙. PublicCard 통일
- v0.1 (11/06) 초안
