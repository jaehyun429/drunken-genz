# REC 기록하기 — 기능명세 대조 점검표

> 위치: `mobile/docs/spec/REC_점검.md` · 2026-12-28 (하영 + Claude)
> 원문: 기능정의서 3.1 기록(REC). 아래 "명세" 칸은 원문 그대로 옮겼다.
> **Claude Code: 이 파일을 위에서부터 읽고, 1단계(점검)를 끝까지 한 뒤 멈춘다. 2단계(채우기)는 하영의 OK 뒤에.**

---

## 0. 작업 규칙

### 1단계 — 점검만 (코드 수정 금지)
각 ID 행마다 아래 칸을 채운다. **코드·DB·서버를 직접 확인한 근거**(파일 경로·함수 이름·DB 칸·API 경로)를 적는다. 추측이면 "추측"이라고 쓴다.

| 칸 | 쓰는 법 |
|---|---|
| 상태 | ✅ 됨 / 🔶 부분 / ❌ 없음 / ⛔ 백엔드 대기 / ❓ 기획 결정 필요 |
| 어디서 | 앱만 / Supabase 직접(테이블·칸) / 서버 API(경로) / 폰 로컬 |
| 근거 | 앱 파일 경로·함수, db/*.sql 의 테이블·제약, server/ 의 라우터 |
| 빠진 것 | 명세와 다른 점, 없는 것 |
| 누가 | 앱(하영) / 소윤 / 재현 / 지은(기획) |

### 1단계 결과로 보고할 것
1. ID 별 표 (이 파일 4장을 채워서 커밋)
2. 아래 "하영 질문 6개"에 대한 답 (2장)
3. 2단계에서 앱이 지금 바로 채울 수 있는 것 목록 — 크기(작음/중간/큼)와 💰 여부
4. 백엔드·기획에 넘길 것 → `명세_차이.md` 에 B-xx 로 추가할 후보 (아직 쓰지 말고 목록만)

### 2단계 — 채우기 (하영 OK 뒤)
- 로직·데이터·상태만. 배치·모양은 P3 디자인 뒤 (ROADMAP 2.9 원칙: 로직 훅 + view 분리)
- 💰 규칙: real 기록 저장·regenerate 는 하영이 누름. 스크립트 반복 호출 금지
- 팀 DB 쓰기 스크립트 금지, supabase 명령은 gen types 만

---

## 1. 지금 알고 있는 것 (점검 출발점 — 맞는지 확인할 것)

- 기록 저장·수정: 앱이 Supabase `experience` 에 직접 insert/update (명세 1.7, CLAUDE.md 3장). T5a 완료, real 확인됨
- 저장 후 질문 생성: DB 트리거 → 웹훅 → 재현 서버. real 확인됨
- 공식 활동 검색: 서버 `GET /v1/activities/search` (main 에 있음). 앱 연결은 됐고 Node·에뮬레이터에서 200 확인. 웹은 CORS
- 정리 확인 `/summarize`, 흐름 요약 `/flow-summary`: 서버 미구현 (소윤)
- 칩 목록: 앱 `choices.ts`, 서버 `constants.py QUESTION_DECISION_CHIPS`. DB 는 개수만 검사
- 조건: `experience.conditions` jsonb, 직접 입력 칩: `custom_chips`
- 명세_차이: B-05 유형 8 vs 7, B-06 칩 목록, B-07 반응 칩, B-08 해봤어요 답(#51)

---

## 2. 하영 질문 6개 (1단계 보고에 답 포함)

1. **공식 활동 찾기(REC-01-③, 01a·b·c)**: 어느 서버 API 를 누가 만들었고, 앱이 어떻게 부르고, 지금 실제로 도는지. 검색 결과 표시(굵게·시기·기록 수·최대 5건·POL-18 5개 미만 숨김), 디바운스 0.3초, 로딩 스켈레톤·실패·결과 없음·"목록에 없어요"·새 활동 등록(REC-01c) 각각. **새 활동 등록 API 가 서버에 있는지** 꼭 확인
2. **장르 → 칩 반영**: REC-02 에서 고른 장르의 칩이 REC-04(한 일)와 REC-06(상황) 에 각각 나오는지. 감정은 장르 무관 공통인지. 장르를 바꾸면 "초기화 확인"을 묻는지(명세) — 지금은 묻지 않고 빼는 것으로 알고 있음
3. **한 줄 → 분석**: REC-07 한 줄이 DB 어느 칸에 저장되고, 분석(ANA) 서버가 그걸 실제로 읽는지 서버 코드에서 확인. 앱 분석 화면은 mock 인지
4. **"저장 요약"**: 명세상 두 가지가 있음 — 구분해서 답할 것
   - REC-07a-① 저장 완료 모달의 "고른 칩 요약" → 앱만으로 되는 것
   - REC-08 정리 확인(AI 가 칩을 다시 뽑아 보여줌) → 서버 `/summarize` 필요(미구현). 단 명세에 "AI 실패 시 고른 버블만 표시", "더 적어보기 질문 최대 2개 = 홈과 같은 질문"이 있으니 **`/summarize` 없이 만들 수 있는 부분**이 얼마나 되는지
5. **선택 단계 버튼**: REC-05·06 은 명세상 "건너뛰기 / 다음"만, REC-04-④ 는 "저장하기 / 다음". 지금 앱은 어떻게 돼 있는지 (→ 회의 안건)
6. **저장 완료 모달 REC-07a**: ① 저장 요약 ② 공개 범위(나만/익명/프로필 → 미리보기) ③ 다음 행동(정리 확인하기 / 나중에) ④ 리마인드 제안(진행 중일 때만, 요일·시각 기본값, 받기면 푸시 권한 처음 한 번) — 각각 되는지

---

## 3. 명세 원문

### REC-01 기록 1/7 · 활동 찾기
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-01-① | 상태 칩 | 단일 선택(진행 중 / 끝), 기본 '끝'. '시작' 상태는 없음(12/01). '진행 중'이면 REC-03의 기간 입력이 시작월~진행 중으로 바뀜 | POL-06 |
| REC-01-② | 활동명 입력 | 필수 2~40자. 입력 중 자동 임시저장. 비어 있으면 '다음' 비활성 | POL-01, POL-02 |
| REC-01-③ | 공식 활동 찾기 | 입력창을 탭하면 검색 모드. 2글자 이상 입력하면 0.3초 뒤 입력창 아래에 관련 활동 목록(REC-01a). 선택하면 입력창이 선택된 활동 칩으로 바뀌고 '다른 활동 찾기'로 해제. 건너뛰어도 저장 가능 | POL-05 |
| REC-01-④ | 다음 | 상태·활동명이 있으면 활성. 앱을 나가면 임시 저장하고 다음에 '이어서 쓰기' 안내 | POL-02 |

### REC-01a 공식 활동 찾기 — 입력 중
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-01a-① | 검색 결과 목록 | 입력과 맞는 글자를 굵게, 활동명·시기·기록 수 표시, 최대 5건. 탭하면 선택(내가 쓴 활동명은 바꾸지 않음)하고 REC-01로 돌아감 | 기록 5개 미만이면 기록 수 숨김(POL-18) |
| REC-01a-② | 목록에 없어요 | 결과가 있어도 항상 목록 맨 아래에 노출 → 새 활동 등록(REC-01c) | POL-05 |
| REC-01a-③ | 로딩·실패 | 로딩 중에는 목록 자리에 스켈레톤 3줄. 실패하면 '검색에 실패했어요' + 다시 시도·건너뛰기 | POL-22 |

### REC-01b 공식 활동 찾기 — 결과 없음
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-01b-① | 결과 없음 안내 | '○○와 맞는 활동이 아직 없어요. 줄임말이라면 정식 이름으로도 찾아보세요' | 줄임말 별칭 매칭(POL-05) |
| REC-01b-② | 새 활동으로 등록 | 새 활동 등록 모달(REC-01c) | POL-05 |
| REC-01b-③ | 연결 없이 계속 | 공식 활동 없이 진행. 나중에 활동 상세에서 연결 가능 | POL-01 |

### REC-01c 새 활동 등록 (모달)
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-01c-① | 정식 활동명 | 필수 2~40자. 비슷한 공식 활동이 있으면 '혹시 이 활동인가요?' 제안 | POL-05 |
| REC-01c-② | 주최·기관 / 시기 | 선택. 시기는 월 단위 | |
| REC-01c-③ | 등록하기 | 내 기록에 '미확인 활동'으로 연결하고 즉시 공개하지 않음. 운영 검수·중복 병합 후 공식 활동으로 전환 | POL-05 |

### REC-02 기록 2/7 · 분류
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-02-① | 장르 | 필수 단일 선택. 고른 장르에 맞는 칩이 REC-04·06에 나옴. 활동명으로 추천 칩 1~2개 표시(자동 선택은 안 함). 모르겠으면 '기타'(공통 칩만) | 장르를 바꾸면 이미 고른 장르별 칩 초기화 확인 |
| REC-02-② | 유형 | 선택 단일. 장르와 별개 분류 | |
| REC-02-③ | 이전 / 다음 | 장르를 고르면 '다음' 활성 | POL-01 |

### REC-03 기록 3/7 · 역할·기간·장소
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-03-① | 역할 | 필수 자유 입력 2~20자. 최근에 쓴 역할을 칩으로 추천 | |
| REC-03-② | 기간 | 필수, 월 단위 선택. 상태 '끝'은 시작월~종료월, '진행 중'은 시작월~진행 중(종료 비활성) | 종료가 시작보다 빠르면 '끝나는 달이 시작보다 빨라요'(POL-06) |
| REC-03-③ | 장소 | 선택. 공개할 때 건물·세부 위치는 넓게 표시하라고 제안 | POL-18 |

### REC-04 기록 4/7 · 주로 한 일
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-04-① | 주로 한 일 | 필수. 공통 칩 + 장르 칩, 복수 선택 최대 3개. 4개째를 탭하면 토스트 '3개까지 고를 수 있어요. 나머지는 한 줄로 적어도 돼요' | POL-03 |
| REC-04-② | 한 줄 보강 | 칩을 고르면 그 칩 아래에 입력창이 열림(선택, 80자). 정리 확인(REC-08)에서 AI가 참고 | |
| REC-04-③ | 직접 입력 | 칩 직접 입력 모달(REC-04a) | POL-04 |
| REC-04-④ | 저장하기 / 다음 | 필수 항목이 모두 채워지면 '저장하기' 활성(→ REC-07a). 더 적으려면 '다음' | POL-01 |

### REC-04a 칩 직접 입력 (모달)
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-04a-① | 입력 | 2~12자. 부적절어·연락처 필터 | POL-04, POL-13 |
| REC-04a-② | 비슷한 칩 제안 | 의미가 가까운 칩이 있으면 '일정 조율과 비슷해요 · 이 칩 쓰기' 제안 | POL-04 |
| REC-04a-③ | 추가 | 칩으로 추가되어 선택된 상태가 됨. 최대 선택 수를 넘으면 추가 불가 안내 | POL-03 |

### REC-05 기록 5/7 · 조건
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-05-① | 조건 축 | 규모·방식·내 역할·자율성. 축마다 복수 선택(예: 정해진 틀 + 일부 자율). '여러 개 고를 수 있어요' 안내를 항상 표시 | POL-03 |
| REC-05-② | 규모 | 혼자 / 2~5명 / 6~15명 / 16명 이상 ('6명 이상' 같은 넓은 구간은 쓰지 않음) | C: 범위가 너무 넓다 |
| REC-05-③ | 건너뛰기 / 다음 | 선택 단계. 건너뛰어도 저장 가능 | POL-01 |

### REC-06 기록 6/7 · 상황·감정
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-06-① | 기억에 남는 상황 | 선택, 최대 2개. 장르별 칩. 고르면 '그때 어떤 일이 있었나요?' 보강 입력 | POL-03 |
| REC-06-② | 감정 | 선택, 최대 2개. 긍정·부정을 같이 고를 수 있음(양가감정). 모든 칩은 같은 스타일 | POL-03, POL-23 |
| REC-06-③ | 건너뛰기 / 다음 | | |

### REC-07 기록 7/7 · 한 줄·저장
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-07-① | 문장 틀 | 틀을 고르면 입력창에 앞부분이 채워짐. '~했지만 ~했어' 포함 | |
| REC-07-② | 한 줄 입력 | 선택 100자. 고른 칩으로 만든 제안 문장 1개를 편집해서 쓸 수 있음 | |
| REC-07-③ | AI 사용 안내 | '고른 버블과 한 줄이 분석·질문에 쓰여요' + 자세히(ANA-01a) | POL-07 |
| REC-07-④ | 저장하기 | → REC-07a. 저장에 실패하면 기기에 보관하고 다시 시도 | POL-22 |

### REC-07a 저장 완료 (모달)
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-07a-① | 저장 요약 | '저장했어요' + 고른 칩 요약 | |
| REC-07a-② | 공개 범위 | 나만 보기(기본) / 익명 공개 / 프로필 공개. 익명·프로필을 고르면 미리보기(PUB-02)로 이동 | POL-17 |
| REC-07a-③ | 다음 행동 | '정리 확인하기'(REC-08) / '나중에'(내 경험 목록) | |
| REC-07a-④ | 리마인드 제안 [11/24] | 상태가 '진행 중'일 때만 '매주 기록 알림 받을까요?' + 요일·시간(기본: 지금 기록한 요일·시각) / 받기·나중에. 받기면 앱 푸시 권한 요청(처음 한 번) | POL-06, POL-21, NOTI-02-⑤ |

### REC-08 정리 확인
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-08-① | 이해한 내용 | 한 일·조건·상황·감정 칩이 미리 선택된 상태로 표시. 탭해서 바꾸고, AI가 추가한 칩은 '자동' 표시 | 한 줄·보강이 없으면 이 화면을 건너뜀. AI 실패 시 고른 버블만 표시(POL-22) |
| REC-08-② | 더 적어보기 | 질문 최대 2개(선택). 질문마다 한 줄 입력칸(선택), '적으면 질문과 관련 경험을 더 잘 찾아드려요' 안내는 입력칸 아래. 답은 보강 원문으로 저장 [확정 11/14] 홈 '더 적어보기'와 같은 질문. 넘긴 질문은 홈에 남음(12/10 탐색에서는 빠짐) (PRD 7.2.1) | |
| REC-08-③ | 내가 쓴 원문 | 한 줄·보강 원문 | |
| REC-08-④ | 맞아요 / 수정할게요 | 맞아요 → 내 경험 상세, 수정할게요 → 칩 편집 | |

### REC-09 진행 중 활동·회차 기록
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-09-① | 흐름 요약 | 회차가 2개 이상일 때 생성. 1개면 '기록이 쌓이면 흐름을 보여드려요' | POL-06 |
| REC-09-② | 회차 기록 목록 | 최신순, 제목은 N주차·날짜 자동. 탭하면 수정. 쓰다 만 회차는 '쓰는 중'으로 맨 위에 표시(POL-02, 11/24) | |
| REC-09-③ | 오늘 기록 | 회차 기록 추가 모달(REC-09a) | |
| REC-09-④ | 리마인드 | '받기'를 고르면 요일·시간 선택(기본: 그 활동을 처음 기록한 요일·시각) 후 앱 푸시 권한 요청. 그 주에 이미 회차를 남겼으면 보내지 않음(11/24). 거부·미지원이면 앱 내 배지 | POL-21 |
| REC-09-⑤ | 끝으로 바꾸기 | 상태를 '끝'으로 변경, 종료월 입력, 흐름 요약 확정 | POL-06 |

### REC-09a 회차 기록 추가 (화면 · 12/01 모달 → 새 화면)
| ID | 요소 | 인터랙션·동작 | 예외·정책 |
|---|---|---|---|
| REC-09a-① | 회차·날짜 | N주차 자동, 날짜 기본 오늘·변경 가능. 활동 정보(활동명·장르·역할)는 보기만. 처음 기록에서 받은 상태·활동명·공식 활동·장르·유형·역할·기간·장소·조건은 다시 묻지 않음(바꾸려면 REC-EDIT) | |
| REC-09a-② | 칩 + 한 줄 | 한 일(선택, 3개)·상황(2개)·감정(2개) 칩 + 한 줄(선택, 100자). 칩은 처음 기록의 장르를 따름. 저장 조건: 칩 1개 이상 또는 한 줄. 목표 1분 | POL-03 |
| REC-09a-③ | 더 적기 | 기본 접힘. 이번 회차만 조건이 달랐을 때, 사진 | POL-24, POL-25 |
| REC-09a-④ | 공개 범위 | 기본은 활동의 공개 설정을 따름. 탭하면 이 회차만 변경 | POL-17 |
| REC-09a-⑤ | 이번이 마지막 회차예요 | 체크하고 저장하면 끝으로 바꾸기(REC-09-⑤)로 이어짐: 종료월 + 결과·배움 한 번 묻기 | POL-06 |
| REC-09a-⑥ | 저장 | 정리 확인(REC-08) 없이 REC-09로 돌아가 회차 목록 맨 위에 추가, 흐름 요약 갱신. 회차 수정은 이 화면을 값이 채워진 상태로 열기 | |

---

## 4. 점검 결과 (Claude Code 가 채움)

> 점검일 2026-12-28, 브랜치 `feat/app-setup` (`b388450`, main #44~#49 반영 뒤). 코드 수정 없음. 경로는 `mobile/` 기준, 서버·DB 는 레포 루트 기준
> 공통 근거: 기록 화면 `src/features/record/screens/StepFields.tsx`(단계별 칸)·`RecordStubs.tsx`(`RecordStepStub` 아래 버튼·저장)·`RecordSavedScreen.tsx`, 규칙 `src/features/record/fields.ts`, 칩 `src/constants/choices.ts`, DB `db/000_soyun_record.sql` `experience`(95~127줄)

| ID | 상태 | 어디서 | 근거 | 빠진 것 | 누가 |
|---|---|---|---|---|---|
| REC-01-① | ✅ | 앱만 → Supabase `experience.status` | `StepFields` `ActivityStep` 진행 중/끝 칩, 기본 `EMPTY_FIELDS.status='done'`. 진행 중 고르면 `periodEnd` 비움 → REC-03 끝 달 "진행 중" 잠김. DB check `status in ('in_progress','done')` | — | — |
| REC-01-② | ✅ | 폰 로컬 → `experience.activity_name` | 입력마다 draft 저장(`draftStore.ts` persist, 7일). `stepReady('activity')` 가 2~40자 아니면 다음 끔(`validateForSave` `ACTIVITY_NAME_MIN/MAX`). DB check `char_length between 2 and 40` | — | — |
| REC-01-③ | 🔶 | 서버 `GET /v1/activities/search` | 서버 `server/app/activities.py` `search`(소윤, main). 앱 `src/api/real/activities.ts`, `StepFields` `OfficialActivitySearch`: 2글자부터(훅 `useActivitySearch`), 0.3초 기다림, 고르면 "공식 활동: 이름" 상자 + 기수 + "연결 끊기". `official_activity_id` 저장. 에뮬레이터·Node 200 확인(12/27) | 명세는 "입력창이 선택된 활동 칩으로 바뀌고 '다른 활동 찾기'" — 앱은 상자 + "연결 끊기"(모양 차이, P3). 웹은 서버 CORS 꺼져 있음 | 앱(P3) |
| REC-01-④ | ✅ | 폰 로컬 | `stepReady` · `RecordEntry`("이어서 쓸까요?", 7일 `isDraftExpired`) · 닫을 때 "임시저장하고 나갈까요?"(`RecordFlow.tsx` `usePreventRemove`) | — | — |
| REC-01a-① | 🔶 | 서버 | 서버: 최대 5건 `ACTIVITY_SEARCH_LIMIT=5`, 기록 5개 미만이면 `record_count` null `ACTIVITY_RECORD_COUNT_MIN=5`(constants.py 88~90), 별칭·초성(activities.py 4·38줄). 앱: 맞는 글자 굵게 `Highlight`, 주최·"기록 N개" 표시 | **"시기" 없음** — 응답 `ActivityItem`(app-types) 에 시기 칸이 없음(id·name·organizer·record_count·genre·type·has_orgs). 굵게는 정확히 같은 글자만(초성·띄어쓰기 일치는 안 굵게) | 소윤(시기 칸) |
| REC-01a-② | ❓ | — | 앱은 목록 아래 "목록에 없으면 활동명만 쓰고 넘어가도 돼요" 글자만 | "목록에 없어요 → 새 활동 등록" 없음. 루트 CLAUDE.md 6장(11/18): "사용자가 새 활동을 등록하는 기능은 없음" 과 명세가 충돌 | 지은 → 소윤 |
| REC-01a-③ | ✅ | 앱만 | `OfficialActivitySearch`: 불러오는 중 스켈레톤 3줄, 실패면 "검색에 실패했어요" + 다시 시도·건너뛰기. 12/28 부터 서버 요청 15초 제한(`src/api/timedFetch.ts`) | — | — |
| REC-01b-① | 🔶 | 서버 + 앱 | 줄임말: 서버가 `aliases` 와 초성으로 찾음(activities.py `activity_search_text(a.name, a.aliases)`). 앱 빈 결과 글자 "찾는 활동이 없어요. 활동명만 쓰고 넘어가도 돼요" | 명세 문구('○○와 맞는 활동이 아직 없어요. 줄임말이라면 정식 이름으로도…')와 다름 | 앱(작음) |
| REC-01b-② | ❓ | — | REC-01a-② 와 같음 | 새 활동 등록 없음 | 지은 → 소윤 |
| REC-01b-③ | 🔶 | 앱만 | 검색 없이 "다음"으로 진행(`official_activity_id` null 저장). 저장 뒤 수정 모드(`/record/activity?editId=`)에서 같은 검색으로 연결 가능 | "활동 상세에서 연결" 전용 버튼 없음 (경험 상세가 아직 뼈대) | 앱 |
| REC-01c-① | ❓ | — | `official_activity` 는 앱·로그인 사용자가 못 읽고 못 씀(`revoke all on official_activity from anon, authenticated` db/000:66). `status` 에 `pending` 값은 있음(db/000:16). 서버에 등록 API 없음(app-types 에 `/v1/activities/search`·`/orgs` 만, activities.py 2줄 "사용자 등록·사용자 입력 묶기는 안 함 (11/18)") | 등록 모달 전체. 서버 API + 운영 검수 흐름 필요 | 지은 → 소윤 |
| REC-01c-② | ❓ | — | 위와 같음 | 위와 같음 | 지은 → 소윤 |
| REC-01c-③ | ❓ | — | 위와 같음. `experience` 에 "미확인 활동" 연결 칸 없음(`official_activity_id` 는 verified 활동만 검색됨) | 위와 같음 | 지은 → 소윤 |
| REC-02-① | 🔶 | 앱만 → `experience.genre` | 분야 → 칩: `didChipsFor`(공통 + 분야별), `situationChipsFor`(choices.ts). 기타 = 공통 한 일만(`DID_CHIPS_BY_GENRE['기타']=[]`), 상황은 직접 입력. **분야를 바꾸면 빠질 칩이 있을 때 확인 창**(`GenreStep` `chipsLostByGenre` → `confirm`, 12/27 T5a-3). DB check 9개 | **활동명으로 추천 칩 1~2개 없음** — 앱은 고른 공식 활동의 분야만 추천(자동 선택 안 함). 활동명 추천은 AI·서버 없음(CLAUDE.md 13장 "분야 추천 후순위") | 지은(후순위 확인)·서버 |
| REC-02-② | ✅ | 앱만 → `experience.type` | 선택, 다시 누르면 해제. `ACTIVITY_TYPES` 7개 = DB check | 기능정의서 6.1 은 8개 (명세_차이 B-05) | 지은 → 소윤 |
| REC-02-③ | ✅ | 앱만 | 이전·다음, `stepReady('genre')` | — | — |
| REC-03-① | ✅ | 앱 + Supabase 읽기 | 2~20자(`ROLE_MIN/MAX`, DB check). 최근 쓴 역할 칩 `useRecentRoles`(내 경험 첫 쪽에서 3개) | — | — |
| REC-03-② | 🔶 | 앱만 → `period_start/end` | 끝 = 시작~끝 필수, 진행 중 = 끝 달 "진행 중" 잠김, "끝나는 달이 시작보다 빨라요"(`validateForSave`, `PERIOD_END_BEFORE_START`). DB check `period_end >= period_start` | "월 단위 **선택**" — 앱은 글자 입력(2026.05 → 2026-05 `normalizeMonth`). 고르는 피커는 P3 | 앱(P3) |
| REC-03-③ | ✅ | 앱 + 서버(공개 때) | 30자 선택(`PLACE_MAX`, DB check). 공개 미리보기에서 장소 가림 제안: 서버 `publish/snapshot.py` `MASKABLE_FIELDS` 에 `place`, 앱 `PublishScreen` "가리면 좋은 곳" | — | — |
| REC-04-① | ✅ | 앱 → `did_chips` | 공통 + 분야 칩 나눠 보임, 최대 3, 4개째 토스트 `DID_LIMIT_TOAST`(`DidStep`). DB check `cardinality between 1 and 3` | — | — |
| REC-04-② | 🔶 | 앱 → `did_notes` | 고른 칩마다 "한 줄만 더", 80자(`CHIP_NOTE_MAX`, DB `jsonb_notes_ok(did_notes, 80)`) | "정리 확인(REC-08)에서 AI 참고" — `/summarize` 서버 없음 | 소윤 |
| REC-04-③ | 🔶 | 앱 → `custom_chips` | "+ 직접 입력" 누르면 그 자리 입력칸(`DirectInput`). 서버는 `did_chips + custom_chips` 를 합쳐 읽음(`questions/prompt.py`·`embedding/text.py`) | 모달이 아니라 그 자리 입력(모양, P3). 직접 입력만으로는 저장 불가 — DB `did_chips` 1개 이상 (B-06) | 앱(P3)·지은 |
| REC-04-④ | ✅ | 앱 | 4단계 아래 "저장하기 / 다음", 저장하기는 `validateForSave` 통과 때만. 저장 → `/record/saved` | — | — |
| REC-04a-① | 🔶 | 앱 + 서버 `POST /v1/pii-check` | (12/28 갱신) 2~12자(`CUSTOM_CHIP_MIN/MAX`), 추가 전 연락처 검사 → 걸리면 "연락처는 칩에 넣을 수 없어요"(`useDirectChip`). 검사 서버 실패·시간 초과면 막지 않고 추가(공개 때 서버가 다시 검사, POL-22). DB 는 길이 검사 없음 | 부적절어 필터 없음 (목록이 어디에도 없음, B-17) | 지은(부적절어 기준) |
| REC-04a-② | ❌ | — | 없음 | "일정 조율과 비슷해요 · 이 칩 쓰기" 제안 없음. 글자 비슷함(앱 규칙)으로 할지 의미(AI)로 할지 정해지지 않음 | 지은 / 앱 |
| REC-04a-③ | ✅ | 앱만 | 추가하면 선택된 칩으로, 3개 차면 토스트(`DirectInput onFull`) | — | — |
| REC-05-① | ✅ | 앱 → `conditions` jsonb | 4축, 축마다 여러 개(`CONDITION_VALUES`), "축마다 여러 개 고를 수 있어요" 늘 표시(`ConditionsStep`). DB check `jsonb_typeof = 'object'` 뿐 | 값 글자 검사는 DB 에 없음 | — |
| REC-05-② | ✅ | 앱만 | `CONDITION_VALUES.scale` = 혼자 / 2~5명 / 6~15명 / 16명 이상 | — | — |
| REC-05-③ | 🔶 | 앱만 | "건너뛰기 / 다음" + 그 아래 작은 "지금 저장하기"(`BottomButtons`) | 명세엔 저장 버튼 없음. ROUTING 4.3 "4단계 이후 어디서든 저장" 을 따라 남김 — 회의 안건 | 지은·하영 |
| REC-06-① | ✅ | 앱 → `situation_chips`·`situation_notes` | 분야별 상황 칩 최대 2, 고르면 "그때 어떤 일이 있었나요?" 80자(`FeelingsStep`). DB check `cardinality <= 2`, 보강 80 | 앱이 "+ 직접 입력"도 받음(프로토타입 REC-06) — 명세 표엔 직접 입력이 없음 | 지은(확인) |
| REC-06-② | ✅ | 앱 → `emotion_chips` | 9개 공통(분야 무관), 최대 2, 같은 스타일 `Chip`, 직접 입력 포함. DB check `<= 2` | — | — |
| REC-06-③ | 🔶 | 앱만 | REC-05-③ 와 같음 | 저장 버튼 여부 회의 안건 | 지은·하영 |
| REC-07-① | ✅ | 앱만 | `ONE_LINER_TEMPLATES` 3개, 고르면 입력칸 채움("~했지만 ~했어" 포함) | — | — |
| REC-07-② | 🔶 | 앱 → `one_liner` | 100자(`ONE_LINER_MAX`, DB check). `oneLinerFromTemplate` | "고른 칩으로 만든 제안 문장" 은 '~했지만 ~했어' + 감정 2개일 때만("힘들었지만 뿌듯했어"). 다른 틀은 틀 글자 그대로 | 앱(작음)·지은(문장 규칙) |
| REC-07-③ | 🔶 | 앱만 | 안내 문구 있음(`OneLinerStep`) | "자세히(ANA-01a)" 누를 곳 없음 — ROUTING 에 ANA-01a 화면·주소 없음 | 지은(ANA-01a 정의)·앱 |
| REC-07-④ | ✅ | Supabase 직접 insert | `useCreateExperience`(다시 시도 0번) → `createRealArchiveRepo.createMine`. 실패하면 draft 그대로 + "다시 시도"(`SaveError`). NETWORK 면 "저장됐는지 확실하지 않아요"(B-03) | — | — |
| REC-07a-① | ✅ | 앱 + Supabase 읽기 | `RecordSavedScreen`: "저장했어요" + 분야·역할·기간·한 일·조건·상황·느낀 점·한 줄 요약(`useMyExperience`) | 모양은 P3 | — |
| REC-07a-② | ❓ | — | 저장 완료에 공개 범위 없음. 공개는 경험 상세 → 공개 설정(`PublishScreen`, 서버 `/v1/publish/*`) | **루트 CLAUDE.md 4장(11/03 회의): "저장 직후 모달에 공개 범위 안 넣음, 공개는 나중에 보관소에서"** 와 명세가 충돌. 프로필 공개는 학교 인증 전이라 서버가 403 | 지은 |
| REC-07a-③ | 🔶 | 앱만 | 한 줄·보강을 썼으면 "정리 확인 ›", 그 밖에 더 수정하기·홈으로·경험 보기(`useRecordSaved`, ROUTING 4.3 v0.3.14) | 명세 "나중에 → 내 경험 목록" 대신 홈으로. 정리 확인 화면 자체가 뼈대(REC-08) | 지은(나중에 어디로)·앱 |
| REC-07a-④ | ❌ | Supabase `notification_setting.reminders` + 서버 알림 | DB: `notification_setting.reminders jsonb` `{ "<experience_id>": { "days": [...], "time": "21:00" } }`(db/001:130), 앱이 직접 씀(RLS `notification_setting_all` db/002:67). 서버 리마인드 발송·그 주 회차 있으면 건너뜀(#40, API 명세 v0.3.10) | 앱에 리마인드 제안·요일·시각 고르기·푸시 권한 요청·토큰 저장(`push_device`, TODO P2-T10b) 전부 없음 | 앱 |
| REC-08-① | ⛔ | 서버 `/summarize` | 서버 없음 — app-types 에 경로 없음, 앱 `repos.recordAi` mock(`src/api/index.ts`), 화면 `/experience/[id]/summarize` 뼈대(`ScreenStub`) | AI 칩 뽑기·'자동' 표시. **명세의 "AI 실패 시 고른 버블만 표시" 는 앱만으로 가능** | 소윤(서버)·앱(대체 화면) |
| REC-08-② | 🔶 | Supabase `question` + 서버 `POST /v1/questions/{id}/answer` | 더 적어보기 = 질문 생성이 만드는 `question.type='write_more'` 최대 2(`QUESTION_WRITE_MORE_MAX=2` constants.py:14). 답 저장 서버 있음(`questions/router.py answer`), 앱 `useAnswerWriteMore` → real 연결됨(`real/questions.ts`) | 정리 확인 화면에 안 붙어 있음. **답은 `question.answer`(1~80자, db/003 check)에 저장 — 명세 "보강 원문으로 저장"과 다름**. 저장 직후엔 질문 생성(약 10초) 전이라 질문이 아직 없을 수 있음 | 앱·지은(저장 위치) |
| REC-08-③ | ❌ | 앱 + Supabase 읽기 | 화면 없음. 데이터는 `experience.did_notes`·`situation_notes`·`one_liner` 로 이미 있음 | 앱만으로 가능 | 앱 |
| REC-08-④ | ❌ | 앱만 | 화면 없음 | 맞아요 → 경험 상세, 수정할게요 → 수정 모드(앱만으로 가능). "칩 편집" 범위는 기획 | 앱·지은 |
| REC-09-① | ⛔ | 서버 `/flow-summary` | 서버 없음(app-types 에 없음), `repos.recordAi.flowSummary` mock | 흐름 요약 전체. "1개면 '기록이 쌓이면…'" 안내는 앱만으로 가능 | 소윤·앱 |
| REC-09-② | ❌ | Supabase `experience_log` | 테이블 있음(db/000:178~197): id 는 앱 UUID, `log_date`, 상황·감정·한 줄·`extras`. 읽기·지우기는 본인 것, 쓰기는 진행 중 경험만(RLS `experience_log_own` with check `status='in_progress'`) | 회차 목록 화면 없음(T5c). N주차 제목은 앱 계산. "쓰는 중" 회차는 폰 draft 가 따로 필요 | 앱 |
| REC-09-③ | ❌ | — | 주소 `/experience/[id]/log/new` 만 있고 뼈대 | T5c | 앱 |
| REC-09-④ | ❌ | REC-07a-④ 와 같음 | 서버 발송·그 주 회차 있으면 건너뜀은 있음(#40) | 앱 화면·푸시 권한·토큰·앱 안 배지 없음 | 앱 |
| REC-09-⑤ | 🔶 | Supabase `experience` update | 수정 모드에서 상태·끝 달을 바꿀 수 있음(`grant update (status, …, period_end …)` db/000:171) | "끝으로 바꾸기" 전용 버튼·흐름 없음. 흐름 요약 확정은 서버 없음 | 앱·소윤 |
| REC-09a-① | ❌ | Supabase `experience_log` | `log_date` 기본 오늘(DB). 화면 없음 | N주차·활동 정보 보기만 — 앱만으로 가능 | 앱 |
| REC-09a-② | ⛔ | Supabase `experience_log` | **DB 와 명세가 다름**: 한 일 칩 칸 없음, `situation_chips` 1~2개 **필수**, `emotion_chips` **정확히 1개**(db/000:183~184, "11/16 피그마 기준") | 명세는 한 일 3·상황 2·감정 2, "칩 1개 이상 또는 한 줄이면 저장" | 지은 → 소윤 |
| REC-09a-③ | 🔶 | `experience_log.extras` | 접힌 선택 항목용 `extras jsonb`(db/000:186). 사진은 MVP 제외(CLAUDE.md 6장 12/1) | 화면 없음. extras 안 모양(조건 등) 정해지지 않음 | 지은·소윤 |
| REC-09a-④ | ⛔ | — | `experience_log` 에 공개 범위 칸 없음 | 회차별 공개 범위 저장할 곳 없음. 공개 스냅샷(`publish/snapshot.py`)에 회차가 들어가는지도 정해지지 않음(추측: 안 들어감 — 스냅샷 칸 목록에 회차 없음) | 지은 → 소윤 |
| REC-09a-⑤ | ❌ | 앱 + `experience` update | 화면 없음. 끝으로 바꾸기는 REC-09-⑤ | "결과·배움 한 번 묻기" 를 어디에 저장할지 없음(`one_liner`? 회차 `one_liner`?) | 지은·앱 |
| REC-09a-⑥ | ❌ | Supabase `experience_log` insert/update | 화면 없음(T5c). 정리 확인 없이 돌아가기·수정은 앱만으로 가능 | 흐름 요약 갱신은 서버(`/flow-summary`) 없음 | 앱·소윤 |

### 12/28 오후 갱신 (REC-08·09·09a 화면 연결 — 위 표는 1단계 점검 당시 값)
| ID | 지금 | 근거 |
|---|---|---|
| REC-08-① | 🔶 (AI 빼고 ✅) | `/experience/[id]/summarize` = `RecordReviewScreen` + `useRecordReview`: 한 일·조건 4축·상황·감정을 목록 순서대로, 고른 것은 켜진 채 → 눌러서 끄고 켬(개수 제한 안내), 맞아요 때 바뀌었으면 기록 수정(Supabase update). AI 칩('자동')은 `/summarize` 없음 → "AI 준비 중" 안내 |
| REC-08-② | ✅ | 이 기록의 더 적어보기 질문(답 안 한 것, 최대 2) + 입력칸 → 맞아요 때 `POST /v1/questions/{id}/answer`. 질문 생성 전이면 "질문을 준비하고 있어요". 에뮬레이터 real: 질문 2개 보임 (답 저장은 안 누름) |
| REC-08-② (홈) | ✅ | (12/29 N8) 홈 '더 적어보기' — 넘긴(답 안 한) write_more 최신 2개 → `/question/[id]/answer` 시트. 에뮬레이터 real 읽기만 |
| REC-08-③ | ✅ | 내가 쓴 한 줄·보강 원문 |
| REC-08-④ | ✅ | 맞아요 → 경험 상세 / 수정할게요 → 수정 모드 / 건너뛰기 |
| REC-09-① | ⛔ (안내만 ✅) | 경험 상세(진행 중): 회차 2개 이상이면 "흐름 요약은 준비 중", 아니면 "기록이 쌓이면 흐름을 보여드려요". `/flow-summary` 없음 |
| REC-09-② | 🔶 | 회차 목록 최신순, "N주차 · MM/DD"(첫 회차 주 = 1주차, TODO(기획)), 한 줄·칩. 탭해서 수정은 ROUTING 에 주소가 없어 못 함 |
| REC-09-③ | ✅ | "+ 오늘 기록" → `/experience/[id]/log/new` |
| REC-09-④ | ✅ | (12/29 N2) 경험 상세 제안 상자 → 받기(권한 처음 한 번) · 요일·시간 바꾸기 `/settings/reminder/[id]` · 거부면 "폰 알림은 꺼져 있어요 · 설정 열기". 에뮬레이터 real 확인 후 되돌림. 앱 안 배지는 N4 알림함 |
| REC-07a-④ | 🔶 | (12/29 N2) 저장 완료에 같은 상자 (진행 중만). real 저장은 💰 라 하영 확인 대기 |
| REC-09-⑤ | 🔶 | "이 활동을 끝으로 바꾸기" → 끝난 달 입력 → 상태 끝·끝 달 저장(Supabase update). 흐름 요약 확정은 서버 없음 |
| REC-09a-① | ✅ | 활동 정보 보기만, 날짜 기본 오늘 |
| REC-09a-② | 🔶 | **DB 기준**으로: 상황 1~2 필수·감정 1 필수·한 줄 100자 (명세와 다름 B-14) |
| REC-09a-⑥ | ✅ | 저장 → 경험 상세로 돌아감, 목록 갱신. id 는 화면 열 때 UUID(`expo-modules-core` uuid), 다시 보내 23505 면 성공, 끝난 활동이면 "끝난 활동이에요" |
| REC-09a-③④⑤ | ❌ | 더 적기·회차별 공개 범위·마지막 회차 (B-14·B-15) |

### 요약
- 전체 55개: ✅ 18 / 🔶 17 / ❌ 10 / ⛔ 4 / ❓ 6 (회의에서 ❓·⛔ 가 정해지면 바뀜)
- 2단계 후보 (앱이 지금 바로, 💰 = Claude 호출 여부):
  - 작음 · 💰 없음: REC-01b-① 결과 없음 문구 / ~~REC-04a-① 직접 입력 2~12자 + 연락처 검사~~ (12/28 완료) / REC-07-② 다른 문장 틀도 고른 칩으로 제안 문장 (규칙은 지은 확인)
  - 중간 · 💰 없음: REC-08 정리 확인 **`/summarize` 없이**: 고른 칩 표시(AI 실패와 같은 모양) + 내가 쓴 원문 + 더 적어보기 질문 2개(있으면) 답하기 + 맞아요/수정할게요 / REC-07a-④·09-④ 리마인드 제안(`notification_setting.reminders`) — 푸시 권한·토큰 저장 포함하면 큼
  - 큼 · 💰 없음: REC-09·09a 회차 기록(T5c) — 단 REC-09a-② DB 칸이 명세와 달라 결정 뒤에
  - 💰 있음: 없음 (더 적어보기 답 저장 `POST /questions/{id}/answer` 는 Claude 안 부름. 답할 때마다 다시 만들기 1회가 늘어날 뿐)
- B-xx 후보 (아직 명세_차이.md 에 안 씀):
  1. 공식 활동 새 활동 등록(REC-01a-②·01b-②·01c) — 명세 vs CLAUDE.md 6장 "사용자 등록 없음(11/18)", 서버 API·검수 흐름 없음 (지은 → 소윤)
  2. 공식 활동 검색 결과에 "시기" 칸 없음(REC-01a-①) (소윤)
  3. 저장 완료 모달 공개 범위(REC-07a-②) — 명세 vs CLAUDE.md 4장 11/03 회의 (지은)
  4. 회차 기록 칩(REC-09a-②) — DB `experience_log` 한 일 칸 없음·상황 1~2 필수·감정 1개 vs 명세 한 일 3·상황 2·감정 2·"칩 1개 또는 한 줄" (지은 → 소윤)
  5. 회차별 공개 범위(REC-09a-④) — 칸 없음 (지은 → 소윤)
  6. 더 적어보기 답 저장 위치(REC-08-②) — 명세 "보강 원문" vs 서버 `question.answer` (지은 → 재현)
  7. 직접 입력 칩 길이·부적절어(REC-04a-①) — 명세 2~12자 vs 앱 임시 15자, 부적절어 목록 없음 (지은; B-06 에 붙여도 됨)
  8. 활동명으로 분야 추천(REC-02-①) — 후순위(CLAUDE.md 13장)와 명세 충돌 여부 (지은)

---

## 5. 화면·라우트 점검 (ROUTING.md v0.3.14 대조, 12/28)

> 실제 파일은 `mobile/` 기준. "구현상"은 코드(`src/navigation/screens.ts` exits·`RecordStubs.tsx`·`useRecordSaved.ts`)와 12/28 에뮬레이터 딥링크(`/record`·`/experience/{id}/log/new`·`/experience/{id}/summarize`)로 확인

| 명세 화면 ID | ROUTING 주소 | 표시 방식 | 실제 파일 | 있음? | 명세상 들어옴 → 나감 | 구현상 들어옴 → 나감 | 뒤로·닫기 | 차이 |
|---|---|---|---|---|---|---|---|---|
| 이어서 쓰기 (POL-02) | `/record` | full (기록 Stack 첫 화면) | `app/(app)/record/index.tsx` → `RecordEntry` | ✅ | 기록하기·알림 → "이어서 쓰기 / 새로 쓰기" | 홈 "기록하기"·draft 알림·탐색 "새 기록 남기기" → draft 있으면 이어서/새로 쓰기, 없으면 바로 `/record/activity` | (선택 화면 자체는 뼈대 ScreenStub) | 선택 화면이 뼈대 모양 (P3) |
| REC-01 | `/record/activity` | full | `record/activity.tsx` → `RecordStepStub` + `StepFields` `ActivityStep` | ✅ | 기록 시작 → 02 | → `/record/genre` (push) | ✕ = 기록 모달 닫기("임시저장하고 나갈까요?", `RecordFlow` `usePreventRemove`) | — |
| REC-01a | (주소 없음) | 화면 안 상태 | `OfficialActivitySearch` | ✅ | 01 입력 중 → 고르면 01 | 같음 | — | — |
| REC-01b | (주소 없음) | 화면 안 상태 | `OfficialActivitySearch` 빈 결과 글자 | 🔶 | 결과 없음 → 01c / 연결 없이 계속 | 글자만 ("활동명만 쓰고 넘어가도 돼요") | — | 새 활동 등록 없음 (B-11) |
| REC-01c | **없음** | (명세: 모달) | 없음 | ❌ | 01a·01b → 등록 → 01 | — | — | 서버 API 없음, CLAUDE.md 6장과 충돌 (B-11) |
| REC-02 | `/record/genre` | full | `record/genre.tsx` → `GenreStep` | ✅ | 01 → 03 | 01 → `/record/role` | ← = 이전 단계 (`router.back`, 없으면 replace) | — |
| REC-03 | `/record/role` | full | `record/role.tsx` → `RoleStep` | ✅ | 02 → 04 | 02 → `/record/did` | ← 이전 | — |
| REC-04 | `/record/did` | full | `record/did.tsx` → `DidStep` | ✅ | 03 → 05 / 저장 → 07a | 03 → `/record/conditions` 또는 저장 → `/record/saved` (replace) | ← 이전 | — |
| REC-04a | (주소 없음) | 명세: 모달 / 구현: 화면 안 입력칸 | `DirectInput` | 🔶 | 04 → 추가 → 04 | 같음 (그 자리 입력) | 취소 | 모달 아님 (P3) |
| REC-05 | `/record/conditions` | full | `record/conditions.tsx` → `ConditionsStep` | ✅ | 04 → 06 (건너뛰기·다음) | 04 → `/record/feelings` (건너뛰기·다음) + "지금 저장하기" → saved | ← 이전 | 명세에 없는 "지금 저장하기" (회의) |
| REC-06 | `/record/feelings` | full | `record/feelings.tsx` → `FeelingsStep` | ✅ | 05 → 07 | 05 → `/record/one-liner` + "지금 저장하기" | ← 이전 | 같음 |
| REC-07 | `/record/one-liner` | full | `record/one-liner.tsx` → `OneLinerStep` | ✅ | 06 → 저장 → 07a | 06 → 저장 → `/record/saved` | ← 이전 | — |
| REC-07a | `/record/saved` | overlay (transparentModal, 제스처 끔) | `record/saved.tsx` → `RecordSavedScreen` + `useRecordSaved` | 🔶 | 저장 → 공개 범위 → 미리보기(PUB-02) / 정리 확인(08) / 나중에(내 경험 목록) + 진행 중이면 리마인드 | 저장 → 더 수정하기(`/record/activity?editId=`) · 홈으로(`/`) · 경험 보기(`/experience/[id]`) · (한 줄·보강 썼으면) 정리 확인. 모두 기록 모달을 닫고 이동(`finish` dismissAll + replace) | 뒤로·제스처 = 홈으로 (`BackHandler`) | 공개 범위(B-13)·리마인드 없음, "나중에" 대신 홈으로 |
| REC-08 | `/experience/[id]/summarize` | push | `experience/[id]/summarize.tsx` → `ScreenStub` (뼈대) | 🔶 | 07a → 맞아요 → 경험 상세 / 수정할게요 → 칩 편집 | 07a "정리 확인 ›" → 뼈대 (나가는 길 "완료 → 경험 상세"만) | ← = 뒤로 | 화면 내용 없음. `/summarize` 서버 없음 |
| REC-09 | `/experience/[id]` (경험 상세 안) | push | `experience/[id]/index.tsx` → `ExperienceStub` (뼈대) | 🔶 | 경험 상세(진행 중) → 회차 목록·흐름 요약·오늘 기록·리마인드·끝으로 바꾸기 | 경험 상세 뼈대: 수정 · 추가 기록(회차) · 질문 · 공개 설정 · 내보내기 · 리마인드 설정 버튼만 | ← 뒤로 | 회차 목록·흐름 요약·끝으로 바꾸기 없음 |
| REC-09a | `/experience/[id]/log/new` | sheet (formSheet) | `experience/[id]/log/new.tsx` → `ScreenStub` (뼈대) | 🔶 | 09 "오늘 기록"·리마인드 푸시 → 저장 → 09 | 뼈대 시트만 (12/28 딥링크로 열림 확인) | 시트 닫기 | 입력·저장 없음 (T5c). 회차 **수정** 주소 없음 |
| REC-EDIT (수정) | `/record/{step}?editId=` | full (같은 기록 Stack) | `RecordStepStub` 수정 모드 (`editId`, `fieldsFromExperience`, `BASE_UPDATED_AT`) | ✅ | 경험 상세 → 수정 → 저장 → 경험 상세 | 경험 상세 "수정" 또는 저장 완료 "더 수정하기" → `/record/activity?editId=` → 저장 → `/record/saved` | ✕ = "수정을 그만둘까요?" | ROUTING R-3 "고칠 단계로 바로" 는 아직 1단계부터 |

**ROUTING 에 없는 명세 화면**
- REC-01c 새 활동 등록 (모달)
- REC-09a **회차 수정** ("이 화면을 값이 채워진 상태로 열기") — `/experience/[id]/log/new` 만 있고 수정용 주소·param 없음
- ANA-01a (REC-07-③ "자세히") — 분석 쪽이지만 기록 화면에서 들어감

**명세에 없는 구현 화면·버튼**
- `/record` "이어서 쓸까요?" 선택 화면 — 명세는 POL-02 정책으로만 ("다음에 '이어서 쓰기' 안내")
- 5·6단계 "지금 저장하기" (ROUTING 4.3 "4단계 이후 어디서든 저장")
- 저장 완료의 "더 수정하기"·"홈으로"·"경험 보기" (12/27 하영 요청, ROUTING v0.3.14)
- `/experience/[id]/questions` 이 경험의 질문 (기록 직후 질문 상태 — 명세는 홈·탐색에서)

**ROUTING 고칠 후보** (고치지 않음)
- 4.3 표의 저장 완료 행 "❓" → REC-07a, 나가는 길에 공개 범위·리마인드 넣을지 결정 뒤 반영
- 4.4 회차 기록 수정 주소 (예: `/experience/[id]/log/[logId]`) 추가 여부
- 4.4 정리 확인 행에 "/summarize 없이 고른 칩·원문·더 적어보기" 대체 동작 적기
- R-3 (수정 진입 단계) 결정

---

## 6. 흐름 경로 점검

| # | 경로 | 명세 | 구현 | 판정 |
|---|---|---|---|---|
| 1 | 기본 | 1→…→7 → 저장 → 07a → 08 정리 확인 → 경험 상세 | 1→…→7 → 저장 → `/record/saved` → (한 줄·보강 썼으면) 정리 확인 **뼈대** → 경험 상세. 12/28 에뮬레이터(가짜 세션)로 1→7·저장 확인, 12/27 real 저장 확인 | 🔶 (08 내용 없음) |
| 2 | 4단계에서 바로 저장 | 04 "저장하기" → 07a | 같음 (`BottomButtons` did) — 12/28 에뮬레이터 | ✅ |
| 3 | 5·6단계 건너뛰기 / 지금 저장하기 | 건너뛰기·다음만 | 건너뛰기·다음 + "지금 저장하기" — 12/28 에뮬레이터에서 5 건너뛰기, 6에서 지금 저장하기 | 🔶 (회의) |
| 4 | 진행 중 → 기간 → 리마인드 | 01 진행 중 → 03 끝 달 비활성 → 07a 리마인드 제안 | 01 진행 중 → 03 "진행 중" 잠김(12/27 웹 확인) → 07a 리마인드 **없음** | 🔶 |
| 5 | 공식 활동 | 검색 → 선택 / 결과 없음 → 새 활동 등록 / 연결 없이 계속 | 검색 → 선택(12/27 웹 가짜, 12/28 에뮬레이터 real 검색 200) / 결과 없음 → 글자 안내만 / 연결 없이 계속 ✅ | 🔶 (등록 ❓ B-11) |
| 6 | 분야 바꾸기 | 칩 초기화 확인 | 빠질 칩이 있으면 확인 창 → 바꾸면 그 칩·보강 빠짐 (12/27 웹 확인) | ✅ |
| 7 | 나갔다 다시 | 이어서 쓰기 안내 + 2일째 알림 | 닫기 "임시저장하고 나갈까요?" → `/record` "이어서 쓰기 / 새로 쓰기" (12/27 웹). 2일째 로컬 알림 `draftReminder.ts` — **알림 권한이 있을 때만 예약** (권한은 첫 저장 뒤에 묻는 원칙인데 그 요청이 아직 없음) | 🔶 (알림은 사실상 안 뜸) |
| 8 | 수정 → 버전 충돌 | REC-EDIT 저장, updated_at 다르면 VERSION_CONFLICT | `?editId=` 수정 → `update … eq(updated_at)` → 0행이면 VERSION_CONFLICT → "최신 내용 다시 불러오기" (12/27 웹 가짜 `conflictOnce`). real 수정은 미확인 | 🔶 (real 미확인) |
| 9 | 회차 기록 | 09 → 09a → 마지막 회차 → 끝으로 바꾸기 | 09a 주소만(뼈대 시트). 끝으로 바꾸기는 수정 모드로 상태·끝 달 바꾸기만 | ❌ (T5c, B-14) |
| 10 | 저장 실패 | 기기에 보관하고 다시 시도 | draft 그대로 + "저장하지 못했어요. 쓴 내용은 폰에 남아 있어요" + 다시 시도. NETWORK 면 "확실하지 않아요"(B-03). 12/28 부터 15초 시간 제한 | ✅ (테스트·웹 가짜 확인, real 실패는 미확인) |
| 11 | 알림·딥링크 진입 | draft 알림 → 이어쓰기, 리마인드 푸시 → 회차 기록 | `draft` → `/record` (12/28 에뮬레이터 딥링크 → 1단계), `reminder` → `/experience/{id}/log/new` (12/28 에뮬레이터 딥링크 → 뼈대 시트). 로그아웃 중 링크는 로그인 뒤로 기억 (ROUTING 6장) | 🔶 (도착 화면이 뼈대) |

판정: ✅ 3 / 🔶 7 / ❌ 1 / ⛔ 0 / ❓ 0

### 명세 흐름도 (색: 초록 ✅ · 노랑 🔶 · 빨강 ❌ · 회색 ⛔ 서버 대기 · 보라 ❓ 기획 결정)

```mermaid
flowchart TD
  START([기록하기 · 알림 · 탐색 새 기록]) --> DRAFT{쓰다 만 기록?}
  DRAFT -- 있음 --> RESUME[이어서 쓰기 / 새로 쓰기]
  DRAFT -- 없음 --> R01
  RESUME --> R01
  R01[REC-01 활동 찾기] --> R01A[REC-01a 검색 결과]
  R01A --> R01
  R01A --> R01B[REC-01b 결과 없음]
  R01B --> R01C[REC-01c 새 활동 등록]
  R01B --> R01
  R01C --> R01
  R01 --> R02[REC-02 분류] --> R03[REC-03 역할·기간·장소] --> R04[REC-04 주로 한 일]
  R04 --> R04A[REC-04a 직접 입력] --> R04
  R04 -- 저장하기 --> R07A
  R04 -- 다음 --> R05[REC-05 조건] --> R06[REC-06 상황·감정] --> R07[REC-07 한 줄]
  R07 -- 저장하기 --> R07A[REC-07a 저장 완료]
  R07A --> PUB[공개 범위 → 미리보기]
  R07A --> REM[리마인드 제안 · 진행 중만]
  R07A -- 정리 확인하기 --> R08[REC-08 정리 확인]
  R07A -- 나중에 --> ARC[내 경험 목록]
  R08 -- 맞아요 --> EXP[경험 상세]
  R08 -- 수정할게요 --> EDIT[REC-EDIT 수정]
  EXP --> EDIT --> R07A
  EXP --> R09[REC-09 진행 중 활동·회차]
  R09 --> R09A[REC-09a 회차 기록] --> R09
  R09A -- 마지막 회차 --> END09[끝으로 바꾸기]
  R09 --> FLOW[흐름 요약]

  classDef ok fill:#cfe8cf,stroke:#3a7d3a,color:#111
  classDef part fill:#fff1b8,stroke:#b38f00,color:#111
  classDef no fill:#f6c9c9,stroke:#b33a3a,color:#111
  classDef wait fill:#dddddd,stroke:#777777,color:#111
  classDef ask fill:#e3d5f5,stroke:#6b4aa0,color:#111
  class RESUME,R01,R01A,R02,R03,R04,R05,R06,R07,EDIT ok
  class R01B,R04A,R07A,EXP,ARC part
  class R09,R09A,END09,REM no
  class R08,FLOW wait
  class R01C,PUB ask
```

---

## 7. 백엔드 연결 지도 (기록 파트)

> "real 확인됨"은 에뮬레이터·웹(real 세션)·Node 로 실제 응답을 본 것만. 💰 = Claude 호출

| 동작 | 읽기/쓰기 | 어디 | 백엔드 준비 | 앱 연결 | 💰 | 데모 가능 |
|---|---|---|---|---|---|---|
| 임시저장 (draft) | 쓰기 | 폰 AsyncStorage `record-draft` | 서버 없음 (설계상 폰만, CLAUDE.md 6장) | real 확인됨 (12/27 웹·12/28 에뮬레이터 이어서 쓰기) | — | ✅ |
| 공식 활동 검색 | 읽기 | 서버 `GET /v1/activities/search` | ✅ 소윤 (main) | real 확인됨 (12/27 Node 200, 12/28 에뮬레이터 "서버 확인" ✅) | — | ✅ (팀 DB 공식 활동은 "멋쟁이사자처럼 대학" 등 적음) |
| 최근 쓴 역할 | 읽기 | Supabase `experience` select (보관소 첫 쪽) | ✅ 소윤 (RLS 본인) | real 확인됨 (보관소 목록 12/27 웹·에뮬레이터) | — | ✅ |
| 경험 저장 | 쓰기 | Supabase `experience` insert | ✅ 소윤 (db/000 제약·권한) | real 확인됨 (12/27 하영 저장 2건, DB 읽기 확인) | 💰 (아래 질문 생성) | ✅ (💰 1회) |
| 질문 생성 (저장 뒤) | 쓰기(서버) | DB 트리거 → 웹훅 → 재현 서버 → `question_batch`·`question` | ✅ 재현 (Vault 12/27) | real 확인됨 (12/27 batch 완료 7~11초, 앱 질문 화면) | 💰 | ✅ |
| 질문 상태·목록 읽기 | 읽기 | Supabase `question_batch`·`question` | ✅ 재현 (RLS) | real 확인됨 (12/27 에뮬레이터 `done` 4개) | — | ✅ |
| 경험 수정 | 쓰기 | Supabase `experience` update `eq(updated_at)` | ✅ 소윤 (`experience_touch_updated_at_trg`) | real 코드 있음 (가짜 세션에서 충돌까지 확인). **real 확인은 하영 에뮬레이터 대기 (12/28)** | — (질문 생성 트리거는 `after insert` 만 db/000:262, 공개 웹훅은 `published_at`·`visibility` 바뀔 때만 :266) | 🔶 |
| 저장 완료 요약 | 읽기 | Supabase `experience` (`useMyExperience`) | ✅ 소윤 | real 코드 있음 (가짜 세션 에뮬레이터 확인) | — | 🔶 |
| 연락처 검사 (직접 입력) | 읽기 | 서버 `POST /v1/pii-check` (정규식, Claude 안 부름 — server/app/pii.py `find`·`strip`) | ✅ 소윤 (main) | real 확인됨 (12/28 Node 200: 전화번호 11자리 → phone, "부스 꾸미기" → 없음 / 에뮬레이터 4단계 직접 입력에서 "연락처는 칩에 넣을 수 없어요", 보통 글자는 추가) | — (💰 카운터 대상 아님) | ✅ |
| 공개 (07a-② 대신 경험 상세에서) | 쓰기(서버) | 서버 `/v1/publish/preview`·`/confirm` → 웹훅 → 임베딩 | ✅ 소윤·재현 | real 확인됨 (12/27 하영 「테스트용3」 익명 공개, 임베딩 1024차원) | — | ✅ |
| 정리 확인 AI (칩 뽑기) | 읽기(서버) | 서버 `POST /summarize` | ❌ 없음 (소윤 미구현) | mock만 (`repos.recordAi`) | (생기면 💰) | ❌ |
| 더 적어보기 답 저장 | 쓰기(서버) | 서버 `POST /v1/questions/{id}/answer` → `question.answer` | ✅ 재현 | real 코드 있음 (12/28 기록 확인 화면, 답 저장은 안 누름) | — | 🔶 |
| 리마인드 설정 저장 | 쓰기 | Supabase `notification_setting.reminders` (db/001:130) | ✅ 재현 (발송 #40) | `src/api/real/notificationSettings.ts` upsert (12/29 N2) | — | ✅ |
| 푸시 권한·토큰 | 쓰기 | Supabase `push_device` | ✅ 재현 (db/001) | 권한 ✅ (`features/notifications/permission.ts`, 12/29) · 토큰은 2차 빌드 (T10b) | — | 🔶 |
| 회차 기록 저장 | 쓰기 | Supabase `experience_log` insert (앱 UUID) | ✅ 소윤 (단 칸이 명세와 다름 B-14) | real 코드 있음 (12/28, `src/api/real/logs.ts`, 화면 있음 — 저장은 안 누름) | — | 🔶 |
| 회차 기록 읽기 | 읽기 | Supabase `experience_log` select | ✅ 소윤 | real 확인됨 (12/28 에뮬레이터, 「테스트용3」 0개) | — | ✅ |
| 흐름 요약 | 읽기(서버) | 서버 `POST /flow-summary` | ❌ 없음 (소윤 미구현) | mock만 | (생기면 💰) | ❌ |
| 2일째 쓰다 만 기록 알림 | — | 폰 로컬 알림 (`draftReminder.ts`) | 서버 없음 (설계상) | 권한이 있을 때만 예약 · 리마인드 받기에서 허용되면 바로 다시 예약 (12/29 N2) | — | ✅ |
| *(기록 밖, 12/28 저녁)* 해봤어요 답 | 쓰기 | Supabase `question.done_answer` update (db/011, 1~80자) | ✅ 재현 #51 (팀 DB 적용) | real 코드 있음 — 새 답은 `done_answer` 에만, 옛 memo `[해봤어요]` 줄은 읽기 호환 (하영 계정엔 옛 줄 0개). **답 남기기는 하영 확인 대기** | — | 🔶 |
| *(기록 밖)* 분석 | 읽기(서버) | 서버 `POST /v1/analysis` (+ `/feedback`·`/criteria/*`) | ✅ 재현 #53·#54·#58 | real 확인됨 (12/28 에뮬레이터: 기록 6개 → 패턴 1개·근거 3개). 응답 버튼은 안 누름 | 💰 처음·다시 분석(기록 바뀜)·새 문장만 — 그 밖엔 저장된 결과 (service.py `analyze`) | ✅ |
| *(기록 밖)* 홈 분석 카드 | 읽기 | Supabase `analysis_run`·`analysis_pattern` + `experience`·`experience_log` 수 | ✅ 재현 (RLS 본인 select) | real 확인됨 (12/28 에뮬레이터 홈: 패턴 한 줄 + 분석 보러 가기) | — (서버 안 부름) | ✅ |

**real 확인됨: 8 / 18** (임시저장·공식 활동 검색·최근 역할·경험 저장·질문 생성·질문 읽기·공개·연락처 검사 12/28). 경험 수정은 하영 확인 뒤 9

기록 밖 12/28 저녁: 분석·홈 분석 카드 real 확인됨, 해봤어요 답(`done_answer`)은 코드만 (하영 확인 대기). 보관소 '내 분석' = `/analysis` 링크 (ROUTING 8장 결정 대기)

---

## 8. 기록 데모 순서 (에뮬레이터 real, 5분)

**미리 할 것** (회의 10분 전)
1. 재현 서버(맥 + ngrok) 켜져 있는지 — 앱 설정 → "서버 확인 (GET 만)" ✅
2. 에뮬레이터 앱 **완전히 다시 켜기** (오래 켜 둔 세션 정리. 12/28 시간 제한 넣었지만 데모는 새로)
3. 탐색에서 「테스트 책축제 스텝」을 한 번 열어 관련 경험 캐시 데우기 (첫 조회 약 20초)
4. 💰 카운터 0으로 (설정 → "💰 카운터 0으로")
5. 새로 저장할지 정하기 — 저장하면 💰 1회 + 팀 DB 에 기록 1개

| # | 화면 | 보여줄 것 | 데이터가 어디서 |
|---|---|---|---|
| 1 | 홈 → 기록하기 → 1단계 | 상태·활동명, 공식 활동 "멋쟁" 검색 → 결과 | **소윤 서버** (`/activities/search`) |
| 2 | 2~3단계 | 분야 고르기 → 칩 바뀜, 분야 바꾸면 확인 창 · 최근 쓴 역할 칩 · 기간(진행 중이면 잠김) | 앱 + **real DB** (최근 역할) |
| 3 | 4단계 | 공통·분야 칩, 4개째 토스트, 직접 입력, 칩별 한 줄 | 앱 |
| 4 | 5~7단계 | 조건 4축, 상황·감정, 문장 틀 "~했지만 ~했어" | 앱 |
| 5 | 저장하기 💰 | 저장 완료 요약 → 경험 보기 | **real DB** insert → **재현 서버** 질문 생성 (💰 1회) |
| 6 | 경험 → 이 경험의 질문 | "준비 중" → 10초 안팎에 질문 4개 | **real DB** (`question_batch`·`question`) ← **재현 서버**가 씀 |
| 7 | 탐색 | 미리 데운 「테스트 책축제 스텝」 해볼 것 → 관련 경험 카드 → 카드 상세 → 반응 | **재현 서버** (`/related`, `/cards`, `/reactions`) |
| 8 | 경험 상세 → 공개 설정 | 미리보기(가림 제안) — 확정은 안 누름(이미 「테스트용3」 공개됨) | **소윤 서버** (`/publish/*`) |
| 9 | (말로만) 아직 없음 | 정리 확인의 AI 자동 버블(`/summarize` 없음), 흐름 요약(`/flow-summary` 없음), 리마인드 (정리 확인 화면·회차 기록·연락처 검사는 12/28 real) | **없음** |
| 10 | **웹으로 넘어가서** 3D 탑 | 아래 "웹 데모" | **real DB** (`experience`) |

- 저장(5)을 빼면 💰 0회 데모: 6은 기존 「테스트 책축제 스텝」의 질문 화면으로 대신
- 실패하면: 서버 확인 ❌ → 재현 서버 꺼짐 (NETWORK 가 정상) / "불러오는 중"이 15초 넘으면 에러 + 다시 시도가 뜸 → 다시 시도

### 8.1 웹 데모 — 3D 탑만 (12/28)

폰은 아직 3D 가 없다 (`BLOCKS_SUPPORTED` false → 늘 리스트, ROADMAP "폰 3D (expo-gl)"). 그래서 **핵심 흐름(1~9)은 에뮬레이터, 3D 탑만 웹 real**.

**미리 할 것**: `mobile` 에서 `npx expo start --web` (`.env.local` 의 `EXPO_PUBLIC_DEV_SESSION=real` → `__DEV__` 테스트 계정 자동 로그인). 에뮬레이터용 Metro(8081)가 이미 켜져 있으면 같은 서버라 브라우저에서 `http://localhost:8081/archive` 만 열면 됨

| # | 화면 | 보여줄 것 |
|---|---|---|
| W1 | `/archive` | 내 경험 N개가 떨어지며 쌓이는 탑, 천천히 돎. 나무 = 진행 중·작성 중, 색 = 끝 (분야 색). 맨 위 지붕 |
| W2 | 블록 길게 누르기 | 위아래가 벌어지고 경험 카드 (상태·공개 범위·분야, 완성 안 됐으면 "완성되지 않은 경험이에요") |
| W3 | 카드 버튼 | 끝 → 경험 보기 / 진행 중 → 이어서 작성하기 (`/record/activity?editId=`). **누르기만, 저장 안 함** |
| W4 | 3D ↔ 리스트 | 오른쪽 위 토글 → `?view=list`, 같은 경험이 카드 목록으로 |

- **웹에서 서버 부르는 화면은 데모 순서에서 뺀다**: 관련 경험(`/related`)·공식 활동 검색(`/activities/search`)·카드 상세·공개. 웹은 CORS·ngrok 이 끼어 실패할 수 있어서 — 이 화면들은 에뮬레이터(1·7·8)에서만 보여준다. 참고: 12/28 저녁 preflight 는 `localhost:8081` 허용(200)으로 확인됐지만, 데모에선 쓰지 않는다
- 탑은 보관소 목록 첫 쪽(20개)만 쌓는다 (ROADMAP 메모)
- 12/28 확인: 웹 real 6개 쌓임 → 「테스트용3」 길게 누름 → 카드 → 이어서 작성하기 주소 → 리스트 전환, 콘솔 에러·button 중첩 경고 없음
