# Q&A (QA) — 기능명세 대조 점검표

> 12/29, 하영 요청. 기준: 지은님 기능명세서 3.3 QA-01~05a + 4.1.3~4.1.6 상태 (12/29 하영이 붙여 준 글) · 서버 main (소윤 #44~#46, `server/app/qa/`, db/008~010) · 앱 `feat/app-setup`
> 같은 형식: `REC_점검.md`·`EXP_점검.md`. 표기: ✅ 됨 · 🔶 일부 · ❌ 없음 · ⛔ 결정 필요. "real" = 에뮬레이터·Node 로 실제 응답을 본 것만
> 앱 열은 Task 가 끝날 때마다 갱신 (Q1~Q6, ROADMAP)

## 1. 한눈에

| 화면 | 라우트 (ROUTING v0.3.20) | 앱 | 서버 |
|---|---|---|---|
| QA-01 카드 Q&A (방문자) | `/card/[id]` 안 | ✅ (Q2, mock 웹·real 빈 상태) | ✅ 카드 상세 `qa[]` |
| QA-02 질문 남기기 | `/card/[id]/ask` (full) · `?edit=` | ✅ (Q3, mock 웹) | ✅ `POST /qa` · `PATCH·DELETE /qa/{id}` |
| QA-03 도움이 된 이유 | `/card/[id]/qa/[qaId]/helpful` (sheet) | ✅ (Q5, mock 웹) | ✅ `POST /qa/{id}/helpful` |
| QA-04·04a·b·c 내 카드 (작성자) | `/card/[id]` · `?answerTo=<qaId>` (화면 안 상태) | ✅ (Q4, mock 웹 · real 은 하영 +test2) | ✅ `POST·DELETE /qa/{id}/answer` |
| QA-05 신고·차단 | `/report?targetType=qa_question\|qa_answer&targetId=` (sheet) | ✅ (Q6, mock 만) | ✅ `POST /reports` |
| QA-05a 글 삭제 안내 | `/report/[id]` + 알림 `content_deleted` | ✅ (Q6, mock) | ✅ `GET /reports/{id}` |

## 2. 서버 동작 확인 (코드 근거, 12/29)

| 명세 | 서버가 하는지 | 근거 |
|---|---|---|
| QA-01-⑤ 나도 궁금해요 → 답변 알림도 받음 | ✅ 첫 답변 때 누른 사람에게 `answer` 알림 (질문자·카드 주인·주인과 차단 관계는 뺌). 답을 고치면 다시 안 감, 지웠다 다시 달면 다시 감 | db/008 `notify_curious_on_answer` (old.answer null → new not null) |
| QA-01-⑤ 내 질문엔 못 누름 · 1인 1회 · 다시 누르면 취소 | ✅ 내 질문·내 카드 400, insert on conflict do nothing / delete | `qa/service.py curious` |
| QA-05-② 차단 → 서로 안 보임 + 내 카드에 질문 못 함 | ✅ 차단 관계(어느 쪽이든)면 카드·질문 404, 목록에서 빠짐, 도움이 된 이유도 빠짐 | `service.py _ASKER_BLOCKED`·`_card`(fetch_public_rows blocked)·`_REASONS` |
| QA-05-③ 신고한 사람에게 바로 숨김 | ✅ 질문: 목록에서 뺌 / 답변: `answer_hidden` true + 글 null | `list_for_card hidden`, `_SELECT answer_hidden` |
| QA-05-③ 작성자가 신고하면 검토 동안 모두에게 숨김 | ✅ 질문 신고 중 `reporter_id = 카드 주인` 이면 모두에게 숨김 (작성자 답변은 작성자 자신의 글이라 해당 없음) | `list_for_card` `r.reporter_id = e.user_id` |
| QA-04c-① 답변 삭제 → 👍·이유도 같이 삭제, 질문·궁금해요는 남음 | ✅ 한 트랜잭션에서 helpful_reason 삭제 + answer null | `service.py delete_answer` |
| QA-01-⑥ 답변 달린 내 질문 수정·삭제 막기 | ✅ **서버도 막음** — 403 `FORBIDDEN`, update·delete 에 `answer is null` 조건을 다시 걸어 그 사이 답이 달린 경우도 막음 | `service.py _mine_unanswered`·`edit`·`delete` |
| QA-01-① 익명 닉네임 한 사람에게 고정 | ✅ 사람마다 고정, **카드가 달라도 같음** (asker_id 의 sha256 → 형용사 20 × 동물 20 = 400가지). 그래서 프로필 그림을 닉네임으로 고르면 한 사람에게 고정됨. 단 400가지라 두 사람이 같은 닉네임·그림일 수 있음 (서버 주석 'ponytail') | `service.py nickname` |
| QA-01-① 순서: 궁금해요 많은 순 → 최신 | ✅ 카드 주인이 보면 답변 기다리는 질문 먼저 (QA-04-①) | `list_for_card order` |
| QA-02-② 10~500자 · QA-04a-② 1~500자 · 연락처 | ✅ 서버도 다시 검사 (연락처 400 `details.pii`) | `service.py _text` |
| QA-02-④ 하루 5개·카드당 3개 | ✅ 429 `QA_DAILY_LIMIT`·`QA_PER_CARD_LIMIT` (`details.limit`), 하루 = 한국 시간 | `service.py ask` |
| 4.1.6 글쓰기 제한 | ✅ 질문·답변 쓰기 때 403 `WRITE_RESTRICTED` (`details.until`), 기한 지나면 0회부터 | `service.py _check_write` |
| QA-03-③ 도움이 된 이유 횟수 | ⚠️ **답변마다 1인 1회** (명세는 1카드 1회) → B-19 | `service.py helpful` |
| QA-03 카드 주인은 못 남김 · 답변 없으면 못 남김 | ✅ 400 | `service.py helpful` |
| 4.1.3 비공개로 숨기면 Q&A 도 숨김, 다시 공개하면 돌아옴 | ✅ 카드가 안 보이면 Q&A 도 404, 내릴 때 qa 행은 안 지움 | `_card`, publish 에 qa 삭제 없음 |
| 4.1.5 신고 인정 → 삭제 + 인정 횟수 +1 / 복구 | ✅ 운영 SQL 함수, 쓴 사람에게 `content_deleted`(report_id·reason)·복구 `report_restored` | db/010 `admin_*` |
| 내 카드에 질문 | 400 (명세에 없음, 앱은 '내 카드예요'로 버튼 숨김) | `service.py ask` |

## 3. 요소별 (앱 열은 Task 마다 갱신)

| ID | 요소 | 앱 | 서버 | 상태 |
|---|---|---|---|---|
| QA-01-① | 목록·익명 닉네임·그림·작성일(7일 안 'N일 전', 그 뒤 '2026.11.24')·앱바 수 | ✅ 그림은 닉네임으로 고른 임시 동그라미 · 수는 'Q&A 질문 N개' 머리말 | ✅ (그림 없음 → B-20) | ✅ |
| QA-01-② | 작성자 답변 배지 / '답변을 기다리고 있어요' + '비슷한 경험 보기 ›' | ✅ 비슷한 경험 = `/search?q=<공식 활동 이름·분야>` 임시 | ✅ (활동 id 없음 → B-21) | ✅ |
| QA-01-③ | 👍 도움이 됐어요 (답변 안에만) | ✅ 수·남김 표시, 누르면 QA-03 | ✅ `helpful_count`·`i_helpful` | ✅ |
| QA-01-④ | 질문 남기기 → QA-02 | ✅ | — | ✅ |
| QA-01-⑤ | 나도 궁금해요 ︿ | ✅ 켬·끔(먼저 바꾸고 실패하면 되돌림), 내 질문·작성자는 숫자만 | ✅ | ✅ (real 누르기는 하영) |
| QA-01-⑥ | ⋯ 신고 / 내 질문 수정·삭제 (답변 전만) | ✅ 메뉴 · 삭제 확인 · 수정 · 신고 | ✅ | ✅ |
| QA-02-①~⑤ | 유형 없음 · 10~500 · 연락처 경고 · 한도 · 카드 이름 | ✅ 연락처는 보내기 전 `/pii-check` → 지우기 확인 / 예시 문구 TODO(기획) | ✅ | ✅ (real 보내기는 하영) |
| QA-03-①~③ | 라디오 5 · 기타 80 · 1회 | ✅ 답변마다 1회 (서버대로, B-19) | ✅ (B-19) | ✅ (real 남기기는 하영) |
| QA-04-①~⑥ | 기다리는 질문 N개 · '나' 배지 · 답변 달기 · 궁금해요 숫자만 · 받은 질문 신고 | ✅ (신고 화면은 Q6) | ✅ | ✅ |
| QA-04a-①~③ | 답변 대상 강조 · ✕ 확인 · 1~500 · '모두에게 공개돼요' · 연락처 | ✅ | ✅ (알림은 서버 트리거) | ✅ |
| QA-04b·c | 답변 수정('수정됨') · 삭제 확인 | ✅ | ✅ | ✅ |
| QA-05-①~③ | 사유 4 (기타 80) · 차단 · 바로 숨김 | ✅ (real 은 하영이 정함 — 운영 검토 대상) | ✅ | ✅ mock |
| QA-05a-① | 지워진 글·사유·인정 횟수 | ✅ + 제한 중이면 풀리는 날 | ✅ | ✅ mock |

## 4. 확인 방법

- 방문자 화면: 남의 공개 카드로 읽기 real. 질문 남기기·나도 궁금해요·도움이 됐어요는 남이 보는 쓰기 → 하영이 누름
- 작성자 화면(QA-04): 하영이 두 번째 계정(+test2)으로 하영의 공개 카드 「테스트용3」에 질문 → 원래 계정으로 답변 (Q4 뒤 순서 안내)
- 신고: real 로 누르면 운영 검토 대상 → mock 으로만, real 은 하영이 정함
