# 탐색·카드·분석·공개·활동 점검표 (EXP · ANA · PUB · VAL · EXP-DT · ACT)

> 12/28 저녁, 하영 요청. 기준: 지은님 기능명세서 3장 EXP·ANA·PUB·VAL·EXP-DT·ACT (12/28 하영이 붙여 준 글) · 브랜치 `feat/app-setup` (main #58 까지 합침) · 실행 중 재현 서버 openapi
> 같은 형식: `REC_점검.md` (기록 파트). 표기: ✅ 됨 · 🔶 일부·코드만 · ❌ 없음 · ⛔ 라우트·결정 필요
> "real 확인됨" = 에뮬레이터·웹(real 세션)·Node 로 실제 응답을 본 것만. 💰 = Claude 호출

## 1. 한눈에

| 화면 | 라우트 | 앱 | 백엔드 | 비고 |
|---|---|---|---|---|
| EXP-01 탐색 (내 질문에서) | `/explore` | ✅ real | ✅ 재현 (질문 DB · `/related`) | 핵심 흐름 ③ real 확인 (12/27) |
| EXP-01a 담기 완료 | `/explore` 안 시트 | ✅ real | ✅ DB `question.saved` (20개 트리거) | |
| EXP-01b·01b-2 이미 해봤어요 | `/explore` 안 시트 | ✅ real | ✅ DB `linked_experience_id`·`done_answer`(#51) | 답은 12/28 `done_answer` 로 |
| EXP-01c 관련 경험 없음 | `/explore` 안 | 🔶 | ✅ `notify_on_related` | ③ 비슷한 질문 보기 ❌ (서버 없음) |
| EXP-01d 관련 경험 더보기 | `/question/[id]` | 🔶 | ✅ `/related` (cursor) | 장르 필터 ❌ (서버 `/related` 에 장르 인자 없음 → 앱이 받은 것 안에서 거르기 가능) |
| EXP-01e 내 경험 고르기 | `/explore` 안 시트 | 🔶 | ✅ DB | 검색 ✅ · 유형 필터 ❌ |
| EXP-02 카드 상세 | `/card/[id]` | 🔶 real | ✅ 재현 `/cards/{id}`·`/reactions` · 소윤 Q&A | 반응 칩 명세 2개로 고침 (12/28). Q&A 쓰기는 mock |
| EXP-03 찾아보기 | `/search` | ✅ real (12/28) | ✅ 소윤 `GET /search` (#31) · 재현 `GET /activities/by-genre` (#58) | 이 표 뒤 붙임 → 3장 |
| EXP-03a 검색 결과 | `/search?q=&group=` | ✅ real | ✅ `GET /search` | |
| EXP-03b 결과 없음 | `/search` 안 | ✅ real | ✅ `suggestions` (#58) | |
| ACT-01·01a 활동 페이지 | `/activity/[id]` (ROUTING v0.3.16) | ✅ real (12/28) | ✅ 재현 #55 `GET /activities/{id}/page`·`PUT·DELETE /save` | 경로(②)·공식 페이지 링크(B-23)는 서버에 없음. 보관소 '담은 활동' ✅ (12/29 N8, '담은 질문' 위 묶음) |
| ANA-01 분석 | `/analysis` | ✅ real | ✅ 재현 #53·#54·#58 | ①배너·01a·⑤·④탭 → 3장 |
| ANA-01b 문장 수정 | `/analysis` 안 | ✅ | ✅ `/analysis/feedback` edit 1~60자 | '직접 수정' 표시 → 3장 |
| PUB-01·02 공개 | `/experience/[id]/publish` | ✅ real | ✅ 소윤 `/publish/*` | ③ 소규모 안내 ❌ (미리보기 응답에 칸 없음) |
| PUB-03 인증·증빙 | 없음 | ❌ | ❌ | MVP 나중 (CLAUDE.md 13장) |
| VAL-01 내 경험이 닿은 곳 | **없음** ⛔ | ❌ | ❌ 서버 API 없음 (`helpful_reason`·`question` 담김은 DB 에) | ROUTING 8장 미결 "reach 화면" |
| EXP-DT 내보내기 | `/export` | ✅ (12/29 2차-a) | 서버 없음 (앱 expo-print·expo-sharing) | 분석 문장·도움이 된 이유는 '준비 중' |

## 2. 요소별

### EXP-01 탐색

| ID | 요소 | 앱 지금 | 백엔드 | 상태 |
|---|---|---|---|---|
| EXP-01-① | 「활동명」에서 나온 질문 ⌄ | 제목 선택기 → 시트, 기본 최근 기록, 0개면 기록하러 가기 | DB `experience` (보관소 목록) | ✅ real |
| EXP-01-② | 전체/해볼 것/상상해보기 | 필터 칩, 더 적어보기 뺌 | DB `question.type` | ✅ |
| EXP-01-③ | 질문 카드 | 유형 태그·질문, ☆ 담기, 해봤어요 / 메모하기 | DB `saved`·`memo`·`linked_experience_id` (앱 update 권한) | ✅ real |
| EXP-01-④ | 관련 경험 1개 미리보기 | 제목·기간·역할·인증·한 줄, 상세보기 → `/card/[id]?fromQuestion=` | 재현 `POST /related` 💰 (캐시 있으면 안 부름) | ✅ real |
| EXP-01-⑤ | 관련 경험 더보기 | → `/question/[id]` | 같은 `/related` cursor | ✅ |
| EXP-01a-①②③ | 담김 확인·관련 경험 보기·5초 실행 취소 | 시트, 담은 수 N/20, 20개 넘으면 에러 문구 | DB 트리거 `question_saved_limit` → `QUESTION_SAVE_LIMIT` | ✅ |
| EXP-01b-①~④ | 남기는 방법 2개 | 내 기록과 연결 / 새 기록 남기기(질문을 draft 에 실어 `/record/activity`) | DB | ✅ |
| EXP-01b-2-① | 추천 기록 최대 3개 | 같은 분야 → 최근 순 (앱 계산) | "관련 높은 기록" 서버 API 없음 | 🔶 TODO(서버) |
| EXP-01b-2-②③④ | 다른 기록 찾기·답·연결하기 | 시트 재사용, 답 → `done_answer` 80자 | DB `done_answer` (#51) | ✅ 코드 · 실제 저장은 하영 확인 대기 |
| EXP-01c-①② | 빈 상태·알려드릴까요 | 좋아요 = 담기 + `notify_on_related`, 이미 담았으면 안내만 | DB · 서버 임베딩 때 다시 맞춤 | ✅ |
| EXP-01c-③ | 비슷한 질문 보기 | 없음 | 없음 | ❌ (서버·기획: "조건을 넓혀"가 뭔지) |
| EXP-01d-①② | 앱바·고른 질문 | ✅ | | ✅ |
| EXP-01d-③ | 목록·장르 필터 | 목록·더 불러오기 ✅, 장르 필터 없음 | `/related` 에 장르 인자 없음 | 🔶 |
| EXP-01e-①②③ | 검색·유형 필터·목록 | 검색·✓·더 불러오기, 유형 필터 없음 | DB | 🔶 |

### EXP-02 카드 상세

| ID | 요소 | 앱 지금 | 백엔드 | 상태 |
|---|---|---|---|---|
| ① | 연결된 질문 배너 | `?fromQuestion=` 일 때만 | DB 내 질문 | ✅ real |
| ② | 태그 요약 (느낀 점) | ✅ | `GET /v1/cards/{id}` | ✅ real |
| ③ | 원문 펼치기 | ✅ 기본 접힘 | 같음 | ✅ |
| ④ | 공식 활동 정보 | 활동·주최·기수만 | ~~비용·사전 지식~~ → 01/02 주최 + 공식 페이지 링크만 (B-09). 링크 칸 없음 (B-23) | 🔶 |
| ⑥ | 반응 | 옛 칩 3개 → **12/28 새 2개(도움이 됐어요/관련성이 부족해요) + '어떤 점이 달랐나요?'** | 재현 `POST /reactions` (#51: DB 5개 다 받음, note 80자) · `helpful_reactions` 작성자만 | ✅ (3장) |
| ⑦ | 질문 남기기 | 내 카드·질문 받기 꺼짐 비활성 글자 ✅. 누르면 `/card/[id]/ask` = **stub** | 소윤 `POST /v1/qa` 있음 (#44~#46) | 🔶 앱 Q&A 저장소가 mock |
| ⑧ | 비공개로 바뀐 경험 | 404 → 안내 | 서버 404 (차단도 404) | ✅ |
| (QA 목록) | 질문·답변 목록 | 목록만 (닉네임·나도 궁금해요·👍 없음) | `CardQa` 에 `asker_nickname`·`curious_count`·`helpful_count` | 🔶 |

### EXP-03 찾아보기 · 03a · 03b

| ID | 요소 | 앱 지금 → 12/28 | 백엔드 | 상태 |
|---|---|---|---|---|
| EXP-03-① | 내 질문에서 / 찾아보기 | 탐색 탭 머리말 전환 → `/search` (ROUTING R-7: 탐색 탭에서 진입) | — | ✅ (3장) |
| EXP-03-② | 검색창 | 2글자부터 `GET /search` | 소윤 `GET /v1/search?q=&group=&cursor=` (Claude 안 부름) | ✅ (3장) |
| EXP-03-③ | 최근 검색 | 폰에만 (ROUTING: 로컬) · 전체 삭제 | — | ✅ (3장) |
| EXP-03-④ | 내 기록에서 찾아보기 | 최근 기록의 활동·분야·한 일·역할 칩 | DB `experience` | ✅ (3장) |
| EXP-03-⑤ | 담은 질문으로 찾아보기 | 담은 질문 + '이 질문으로 찾기 ›' — "질문이 바꾼 변수"는 `question.axis` 를 검색어로 | DB `question` (`axis` 는 비어 있을 수 있음 → 질문 글자 일부) | 🔶 TODO(기획) 변수 뽑는 법 |
| EXP-03-⑥ | 장르로 둘러보기 | 분야 칩 → 그 분야 공식 활동 목록 | 재현 `GET /v1/activities/by-genre?genre=` (#58) | ✅ 목록까지. 누르면 ACT-01 ⛔ |
| EXP-03a-① | 결과 묶음 + 필터 칩 | 공식 활동 / 역할·한 일 / Q&A, 묶음별 3개 + 더보기 = 그 묶음 필터 | `group=all·activities·content·qa` | ✅ (3장) |
| EXP-03a-② | 공식 활동 행 | 활동명·분야·경험 수, 5개 미만이면 '경험이 아직 적어요'. 탭 → ACT-01 ⛔ | `experience_count` 5개 미만이면 null | 🔶 |
| EXP-03a-③ | 관련 경험 카드 | 미리보기 카드 재사용 → `/card/[id]` (배너 없음) | `content.items[].card` (PublicCard) | ✅ (3장) |
| EXP-03a-④ | Q&A | 질문·답·활동명 → `/card/[id]?qa=` | `qa.items` | ✅ (3장) |
| EXP-03a-⑤ | 관련도 순만 | 서버 순서 그대로 | | ✅ |
| EXP-03b-①② | 결과 없음 + 혹시 이 활동인가요? | 문구 + `suggestions` 최대 3개 | `suggestions` (#58) | ✅ (3장, 탭 → ACT-01 ⛔) |

### ACT-01 활동 페이지 — 12/28 연결 (`/activity/[id]`)

| ID | 요소 | 백엔드 | 상태 |
|---|---|---|---|
| ACT-01-① | 공식 활동 정보 | `ActivityPageOut.activity` (이름·주최·분야·유형·경험 수). 01/02 결정: 주최 + 공식 페이지 링크만 — 링크 칸이 서버에 없음 (B-23) | 🔶 서버 |
| ACT-01-② | 경로 (전 → 다음) | 응답에 없음 | ❌ 서버 |
| ACT-01-③ | 활동 담기 / 해봤어요 | `PUT·DELETE /activities/{id}/save`, `saved`·`notify` · 해봤어요 → REC-01 공식 활동 미리 선택 (`startRecordForActivity`, draft 칸) | ✅ real 코드 (담기는 안 누름) · 기록 미리 선택 에뮬레이터 확인 |
| ACT-01-④ | 후기 2개 + 더보기 | `reviews` (PublicCard cursor, `?group=reviews`) | ✅ 앱 (화면 안 더 불러오기) |
| ACT-01-⑤ | Q&A 나도 궁금해요 순 2개 | `qa` (`?group=qa`) → 카드 `?qa=` | ✅ 앱 |
| ACT-01a-①~④ | 경험 적음·알려드릴까요·비슷한 활동·먼저 남기기 | `few: true` 면 `reviews`·`qa` null + `similar` | ✅ real 확인 (12/28 「멋쟁이사자처럼 대학」: 경험 적음·비슷한 활동 5개) |
| — | 보관소 '담은 활동' | `GET /activities/saved` | ✅ 서버 · ✅ 앱 (12/29 N8 `repos.activities.saved`, 보관소 '담은 질문' 위 묶음 → `/activity/[id]`) |

→ 찾아보기 공식 활동 행·장르로 둘러보기·혹시 이 활동인가요가 여기로 옴. 전부 Claude 안 부름 (💰 카운터 대상 없음)

### ANA 분석

| ID | 요소 | 앱 | 백엔드 | 상태 |
|---|---|---|---|---|
| ANA-01-① | AI 사용 범위 배너 + 자세히 | → 12/28 | 고정 글 (서버 없음) | ✅ (3장) |
| ANA-01-② | 패턴 카드 3 + 더보기 5 | ✅ | `POST /v1/analysis` 💰(처음·다시 분석만) | ✅ real |
| ANA-01-③ | 응답 4버튼·다시 묻는 카드·홈 요약 | ✅ · 홈 카드 '다시 확인할 패턴 N개' | `/analysis/feedback` · DB `analysis_pattern` | ✅ real (응답 버튼은 안 누름) |
| ANA-01-④ | 선택 기준 나만 보기/공개용 탭·'새 문장 1/3'·근거 부족 문구 | 두 문장을 같이 보임 → 12/28 탭·횟수·문구 | `/criteria/feedback`·`/criteria/retry` 💰 하루 3회 | ✅ (3장) · 패턴 2개부터라 하영 계정은 아직 안 보임 |
| ANA-01-⑤ | 다음에 해볼 것 (담은 질문 + 관련 경험) | → 12/28 담은 질문 목록 + 관련 경험 보기 | `saved_questions` | ✅ (3장) |
| ANA-01a-① | AI가 읽은 것 / 안 읽은 것, 원문 제외 옵션 | 글 ✅ · 원문 제외 옵션 ❌ | 서버에 옵션 없음 | 🔶 |
| ANA-01b-① | 60자·톤 힌트·'직접 수정' 표시 | → 12/28 | `edited_text` | ✅ (3장) |
| (보관소) | '내 분석' | `/analysis` 링크 (ROUTING 8장 결정 대기) | DB 직접 가능 | 🔶 |

### PUB · VAL · EXP-DT

| ID | 요소 | 앱 | 백엔드 | 상태 |
|---|---|---|---|---|
| PUB-01-① | 공개 단계 3개 | ✅ (프로필은 인증 전이라 막힘 — CLAUDE.md 4장) | 소윤 `/publish/preview` | ✅ real |
| PUB-01-② | 질문 받기 | ✅ | `/publish/settings` | ✅ |
| PUB-01-③ | 프로필 공개 (인증) | 403 안내 | `PROFILE_VERIFICATION_REQUIRED` | 🔶 (베타 불가) |
| PUB-01-④ | 하향 확인 | 공개 내리기 확인 창 ✅ | `/publish/unpublish` | ✅ |
| PUB-02-①② | 미리보기·가림 수락/무시 | ✅ | `mask_suggestions` | ✅ real (테스트용3) |
| PUB-02-③ | 소규모 안내 (5개 미만) | 없음 | 미리보기 응답에 "적음" 칸 없음 | ❌ 소윤 (칸 요청 후보) |
| PUB-02 (01/02) | 연락처 걸린 곳 표시 + 경고 + "그대로 공개" | ✅ 막지 않음 | `pii_warnings` · "검토 필요" 표시는 없음 (B-22) | 🔶 |
| PUB-02-④ | 확인 체크 후 공개하기 | 확인 버튼 | | 🔶 체크박스 없음 |
| PUB-03 | 학교 메일·증빙 | 없음 | 없음 | ❌ MVP 나중 |
| VAL-01-①~④ | 받은 질문·담긴 횟수·도움 이유·자주 언급 | 없음 | 서버 API 없음, 주소 없음 | ❌ ⛔ |
| EXP-DT-① | 장르·기간 필터 + 기록 체크, 0개면 비활성 | ✅ 분야·시작한 해 + 체크 (`?ids=` 미리 체크), 내 경험 가볍게 전부 | 앱 | ✅ 에뮬레이터 |
| EXP-DT-② | 버블 요약 / 한 줄·원문 / 공개용 분석 문장 / 도움이 된 이유 | 버블·한 줄·원문 ✅ · 공개용 분석 문장 ✅ (12/29, DB `analysis_run.criteria` 의 `edited_public` ?? `public` 직접, Claude 안 부름 — 없으면 '분석을 먼저 열어 주세요' + 분석 열기) · 도움이 된 이유 '준비 중' (Q&A 명세 뒤) | 재현 analysis_run (RLS select 본인) | 🔶 (하영 계정은 public 비어 있어 안내 확인) |
| EXP-DT-③ | PDF·텍스트 복사, 미리보기, 실패 시 다시 시도 | PDF → 공유 창 ✅ (한글 확인) · 텍스트 → RN 공유 창(복사 포함, expo-clipboard 안 씀) · 미리보기는 아래에 글로 · 실패 글 + 다시 누르기 | 앱 (`features/export/exportDoc.ts` 순수 함수, CLAUDE.md 12장) | ✅ 에뮬레이터 |

## 3. 12/28 저녁에 붙인 것 (커밋별)

| 커밋 | 내용 |
|---|---|
| (이 문서) | 점검표 |
| EXP-02-⑥ | 반응 칩을 명세 2개로 (도움이 됐어요 / 관련성이 부족해요) + '어떤 점이 달랐나요?' (80자, 선택) + ⓘ 안내. 내 카드면 '도움이 됐어요 N' |
| EXP-03 | `/search` 찾아보기 화면: 검색창·최근 검색(폰)·내 기록에서·담은 질문으로·장르로 둘러보기 / 결과 묶음·필터 칩·더보기 / 결과 없음 + 혹시 이 활동인가요. 탐색 탭에 '내 질문에서 / 찾아보기' |
| ANA | AI 사용 범위 배너 + 자세히, 다음에 해볼 것, 선택 기준 탭·'새 문장 N/3'·근거 부족 문구, '직접 수정' 표시 |

## 4. 결정이 필요한 것

| 무엇 | 누가 | 왜 |
|---|---|---|
| ~~`/activity/[id]` 라우트 (ACT-01)~~ | ✅ 12/28 하영 OK, ROUTING v0.3.16 | |
| `/reach` 라우트 (VAL-01) | 하영 → 재현·소윤 (서버 API) | ROUTING 8장 미결. 서버 API 없음 |
| `expo-print` 설치 (EXP-DT) | 하영 | 네이티브 모듈 → 개발 빌드 다시 (폰 3D expo-gl 과 같이 하면 한 번에) |
| ~~반응 칩 (B-07)~~ | ✅ 01/02 지은: 2개 | **명세대로 2개로 바꿈** (12/28). DB 는 옛 3개도 받음 — 옛 칩 정리는 재현 |
| 공개 소규모 안내 칸 (PUB-02-③) | 소윤 | 미리보기 응답에 '같은 활동 5개 미만' 표시가 없음 |
| 비슷한 질문 보기 (EXP-01c-③) | 지은 → 재현 | "조건을 넓혀"의 뜻, 서버 없음 |
| 담은 질문으로 찾기의 "변수" (EXP-03-⑤) | 지은 | `axis` 가 비어 있는 질문이 많음 |
| 분석 원문 제외 옵션 (ANA-01a) | 지은 → 재현 | 서버 옵션 없음 |
