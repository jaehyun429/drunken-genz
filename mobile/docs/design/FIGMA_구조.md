# FIGMA_구조 — 화면 ↔ 피그마 프레임

> 위치: `mobile/docs/design/FIGMA_구조.md` · 2026-12-31 · 피그마 쪽 칸 채움 (P3-T3c, 화면 38개)
> 앱 쪽 기준: `docs/ROUTING.md` 4장 = `src/navigation/screens.ts`. 화면이 바뀌면 ROUTING 먼저

## 1. 피그마 파일

- 파일 `Service-Design` · key `0lHW5ltvzMwYxSTVDyTO2h`
- 받은 링크의 페이지: `73:8166` "🛠️ Screens (Comment)" — 화면 옆에 설명 메모가 붙은 페이지. 구역은 HOME / 홈화면(`165:7541`), ARC / 보관소(`165:8059`) 둘. **화면 만들 때 기준은 이 페이지**
- 기준 프레임 402×874 (아이폰). 글자·간격 세부는 화면을 만들 때 노드 하나씩 읽는다
- **MCP 응답 원본**은 `docs/design/figma-raw/` 에 저장하고 다시 쓴다 (같은 노드를 또 부르지 않기). 레포가 공개라 **git 에는 안 올림** — 없으면 다시 받아야 함

| 날짜 | 부른 것 | 노드 | 저장한 파일 | 한도에 잡힌 호출 |
|---|---|---|---|---|
| 12/31 | `get_metadata` | `73:8166` | `figma-raw/73-8166_metadata.xml` | 1 |
| 12/31 | `get_metadata` (페이지 목록) | — | `figma-raw/pages.txt` | 1 |
| 12/31 | `get_libraries` | 파일 | `figma-raw/libraries.json` | 1 |
| 12/31 | `get_metadata` | `1:2` Component | `figma-raw/1-2_metadata.xml` | 1 |
| 12/31 | `get_metadata` | `1:3` Screens (Working On) | `figma-raw/1-3_metadata.xml` | 1 |
| 12/31 | `get_metadata` | `0:1` Foundation | `figma-raw/0-1_metadata.xml` | 1 |
| 12/31 | `get_metadata` | `263:2417` 3D Component | `figma-raw/263-2417_metadata.xml` | 1 |
| 12/31 | `get_screenshot` | `165:7541` HOME 구역 | `figma-raw/165-7541_HOME.png` | 1 |
| 12/31 | `get_screenshot` | `165:8059` ARC 구역 | `figma-raw/165-8059_ARC.png` | 1 |
| 12/31 | `get_variable_defs` | `90:1576` gradient/blue-neutral | (3장에 적음) | 1 |

| 12/31 | `get_design_context`·`get_screenshot` 버튼·아이콘 | `103:3805` `100:3243` `119:417` `119:404` `100:3172` `90:1952` `140:5404` `140:5409` | `figma-raw/ctx/` | 8 |
| 12/31 | `get_design_context` 칩·입력칸·체크·토글 | `118:386` `118:367` `122:2868` `118:332` `118:393` `118:402` `116:2523` `118:410` `70:4092` | `figma-raw/ctx/` | 9 |
| 12/31 | `get_design_context` 카드·배지 | `105:326` `137:2638` `113:1837` `150:608` `150:627` `150:646` `137:2561` `137:2489` `146:2204` `140:4296` | `figma-raw/ctx/` | 10 |
| 12/31 | `get_design_context` 머리·탭바·시트·토스트·상태 | `105:341` `111:1576` `64:3385` `168:10856` `137:1625` `105:262` `105:284` `137:1915` `119:393` `105:317` `120:509` `120:499` `120:542` | `figma-raw/ctx/` | 13 |
| 12/31 | `get_design_context` 진행 단계·구분선·목록 줄·구간 선택 | `120:381` `120:548` `119:378` `119:367` | `figma-raw/ctx/` | 4 |

합계 **54회** (`whoami`·`create_session` 은 뺌). 01/02 기획 23장 화면(QA-03a·EXP-02b·ARC-03·EXP-02a·VAL-01a)은 다른 파일에 있고 권한이 없어 0회 — 지금 모양은 부품으로 만든 임시. 호출 수는 우리가 센 값이고, 피그마가 남은 한도를 알려 주지는 않는다.

### 페이지

| 페이지 | 노드 | 무엇 | 앱에서 |
|---|---|---|---|
| 🛠️ Screens (Comment) | `73:8166` | 홈·보관소 시안 + 동작 주석 | **기준** |
| Screens (Working On) | `1:3` | 작업 중인 홈·보관소(`73:9881`·`137:3450`), 기획 와이어프레임(`3:379`·`1:208`), 비어 있는 REC 구역(`165:6647`), 숨긴 폐기 구역 | 기획 와이어 참고만 |
| Component | `1:2` | 부품 | `부품_대조.md` |
| Foundation | `0:1` | 색·글자·간격·그림자·아이콘 24종(20·32 크기) | 토큰은 JSON 이 원본 |
| 🎁 3D Component | `263:2417` | 블록 모델·색·탑 모양 안내 | 3D 세션이 볼 것 |
| Reference-Study | `3:2496` | 참고 자료 (안 읽음) | — |

## 2. 화면 표

- **앱 상태**: `새 부품` = 새 부품·토큰으로 바꿈 (12/31 P3-T5. 시안이 오면 배치를 다시 맞춤) / `와이어` = 로직 끝, 회색 와이어프레임 (view 만 바꾸면 됨) / `뼈대` = 개발용 간판이거나 응답을 글자로 보여주는 화면
- **시안**: `✅ 시안` = 명금님 디자인 / `기획 와이어만` = 기획이 만든 회색 틀(페이지 `1:3`)만 있음, 디자인 전 / `❌ 없음`
- **상태 프레임**: 로딩·빈 화면·에러·잠김 같은 상태 시안이 있는지
- view 경로는 `src/features/` 아래

| 화면 ID | 화면 | 주소 | 표시 | view | 앱 상태 | 피그마 프레임 (노드) | 상태 프레임 | 시안 |
|---|---|---|---|---|---|---|---|---|
| ❓ | 시작 | `/welcome` | push | `auth/screens/WelcomeScreen` | 새 부품 | — | — | ❌ 없음 |
| ❓ | 로그인·가입 | `/login` | push | `auth/screens/LoginScreen` | 새 부품 | — | — | ❌ 없음 |
| PRF-⑨ | 프로필 만들기 (닉네임 필수) | `/onboarding/profile` | push | `profile/screens/OnboardingProfileScreen` | 새 부품 | — | — | ❌ 없음 |
| HOME-01 | 홈 | `/` | 탭 | `home/screens/HomeScreen` | 와이어 | `165:7700` 01a 잠금(처음 화면) · `165:8000` 01b 잠금 해제 · `165:7817` 01b 최근 경험 고름 · `165:7877`·`171:11035` 01b 더보기(1)(2) · `165:7756` 01c 미뤄둔 경험 · `165:7937` 01 알림 있음 | 선택·잠김·메뉴 있음 / **빈·로딩·에러 없음** | ✅ 시안 |
| ARC-01/03 | 내 경험 (블록/리스트 · 담은 질문 · 내 분석) | `/archive` | 탭 | `archive/screens/ArchiveScreen` | 새 부품 (블록은 전) | `165:8154` 01 3D · `165:8418`·`165:8435` 02a 미완성 블록(1)(2) · `165:8452`·`165:8466` 02b 완성 블록(1)(2) · `165:8166`·`165:8206`·`165:8186` 03a 리스트(1)~(3) · `165:8303`·`165:8326`·`165:8349`·`165:8372`·`165:8395` 04 담은 질문(1)~(5) | 선택·메뉴·밀기·필터 있음 / **빈·로딩·에러·장르별 정렬 없음** | ✅ 시안 |
| ❓ | 탐색 | `/explore` | 탭 | `explore/ExploreScreen` | 새 부품 | EXP-01 `3:1128` | 관련 경험 없음 `3:1213` | 기획 와이어만 |
| PRF | 내 프로필 | `/profile` | 탭 | `profile/screens/MyProfileScreen` | 새 부품 | PRF-01 `1:357` | 없음 | 기획 와이어만 |
| ❓ | 기록 시작 (이어쓰기 확인) | `/record` | 전체 화면 | `record/screens/RecordEntryScreen` | 새 부품 | — | — | ❌ 없음 |
| REC-01 | 활동 찾기 (상태·활동명·공식 활동·기수) | `/record/activity` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 새 부품 | REC-01 `3:384` | 입력 중 `3:433` · 결과 없음 `3:480` | 기획 와이어만 |
| REC-02 | 분류 (분야·유형) | `/record/genre` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 새 부품 | REC-02 `3:521` | 없음 | 기획 와이어만 |
| REC-03 | 역할·기간·장소 | `/record/role` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 새 부품 | REC-03 `3:581` | 없음 | 기획 와이어만 |
| REC-04 | 주로 한 일 (칩 1~3 + 보강 80자) | `/record/did` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 새 부품 | REC-04 `3:640` | 직접 입력 창 `3:902` | 기획 와이어만 |
| REC-05 | 조건 | `/record/conditions` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 새 부품 | REC-05 `3:704` | 없음 | 기획 와이어만 |
| REC-06 | 상황·감정 | `/record/feelings` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 새 부품 | REC-06 `3:756` | 없음 | 기획 와이어만 |
| REC-07 | 한 줄 | `/record/one-liner` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 새 부품 | REC-07 `3:812` | 없음 | 기획 와이어만 |
| ❓ | 저장 완료 | `/record/saved` | 투명 모달 | `record/screens/RecordSavedScreen` | 새 부품 | REC-07a `3:937` | 없음 | 기획 와이어만 |
| ARC-? | 경험 상세 | `/experience/[id]` | push | `archive/screens/ExperienceDetailScreen` | 새 부품 | REC-09 `3:1054` (진행 중만) | 없음 | 기획 와이어만 |
| REC-08 | 정리 확인 (+ 더 적어보기) | `/experience/[id]/summarize` | push | `record/screens/RecordReviewScreen` | 새 부품 | REC-08 `3:980` | 없음 | 기획 와이어만 |
| ❓ | 이 경험의 질문 | `/experience/[id]/questions` | push | `question/screens/ExperienceQuestionsScreen` | 새 부품 | — | — | ❌ 없음 |
| PUB-01 | 공개 설정 (범위 → 미리보기·가림 → 확정) | `/experience/[id]/publish` | 모달 | `publish/screens/PublishScreen` | 새 부품 | PUB-01 `3:1806` · PUB-02 `3:1858` | 없음 | 기획 와이어만 |
| ❓ | 회차 기록 | `/experience/[id]/log/new` | 시트 | `archive/screens/LogNewScreen` | 새 부품 | — | — | ❌ 없음 |
| ❓ | 질문 상세 + 관련 경험 | `/question/[id]` | push | `explore/RelatedScreen` | 새 부품 | — | — | ❌ 없음 |
| ❓ | 더 적어보기 답하기 | `/question/[id]/answer` | 시트 | `question/screens/QuestionAnswerScreen` | 새 부품 | — | — | ❌ 없음 |
| EXP-02 | 카드 상세 (Q&A·도움 이유·반응) | `/card/[id]` | push | `cards/screens/CardDetailScreen` | 새 부품 | EXP-02 `3:1256` · QA-01 `3:1354` | 없음 | 기획 와이어만 |
| QA-02 | 질문 남기기 (전체 화면) · 내 질문 수정 ?edit= | `/card/[id]/ask` | 전체 화면 | `qa/screens/QaAskScreen` | 새 부품 | QA-02 `3:1551` (모달로 그려짐. 앱은 전체 화면) | 없음 | 기획 와이어만 |
| QA-03 | 도움이 된 이유 | `/card/[id]/qa/[qaId]/helpful` | 시트 | `qa/screens/HelpfulScreen` | 새 부품 | QA-03 `3:1596` | 없음 | 기획 와이어만 |
| ❓ | 남의 프로필 | `/user/[id]` | push | `profile/screens/UserStub` | 뼈대 | — | — | ❌ 없음 |
| QA-05 | 신고·차단 | `/report` | 시트 | `qa/screens/ReportScreen` | 새 부품 | CC-04 `3:1687` | 없음 | 기획 와이어만 |
| QA-05a | 글 삭제 안내 | `/report/[id]` | push | `qa/screens/DeletedReportScreen` | 새 부품 | — | — | ❌ 없음 |
| ANA-01 | 분석 | `/analysis` | push | `analysis/screens/AnalysisScreen` | 새 부품 | ANA-01 `3:1727` | 읽은 것 `3:2000` · 문장 수정 `3:2031` | 기획 와이어만 |
| ❓ | 알림함 | `/notifications` | push | `notifications/screens/InboxScreen` | 새 부품 | — | — | ❌ 없음 |
| ❓ | 설정 | `/settings` | push | `settings/screens/SettingsScreen` | 새 부품 | — | — | ❌ 없음 |
| ❓ | 알림 설정 | `/settings/notifications` | push | `notifications/screens/NotificationSettingsScreen` | 새 부품 | — | — | ❌ 없음 |
| ❓ | 활동별 리마인드 | `/settings/reminder/[experienceId]` | push | `notifications/screens/ReminderScreen` | 새 부품 | — | — | ❌ 없음 |
| ACT-01 | 활동 페이지 | `/activity/[id]` | push | `activity/screens/ActivityScreen` | 새 부품 | — | — | ❌ 없음 |
| EXP-03a | 찾아보기 검색 | `/search` | push | `search/screens/SearchScreen` | 새 부품 | — | — | ❌ 없음 |
| PRF-⑩ | 프로필 편집 | `/profile-edit` | 모달 | `profile/screens/ProfileEditScreen` | 새 부품 | PRF-02 `1:458` | 없음 | 기획 와이어만 |
| ❓ | 내보내기 | `/export` | 모달 | `export/screens/ExportScreen` | 새 부품 | EXP-DT `3:2091` (데스크톱 크기) | 없음 | 기획 와이어만 |

주소 없이 화면 안에서 뜨는 것 (피그마에는 따로 프레임이 있을 수 있음):

| 화면 ID | 무엇 | 어디 | 피그마 프레임 (노드) |
|---|---|---|---|
| EXP-01a·01b·01b-2·01c·01e | 담기 완료 · 이미 해봤어요 2단계 · 관련 경험 없음 · 내 경험 고르기 | `/explore` 시트, `explore/parts.tsx` | 기획 와이어: 01a `3:1474` · 01b `3:1502` · 01c `3:1213` |
| QA-01·01a | 카드 Q&A 목록 | `/card/[id]` 안, `qa/screens/QaSection.tsx` | 기획 와이어: QA-01 `3:1354` |
| QA-04a | 답변 쓰기 입력창 | `/card/[id]?answerTo=`, `qa/screens/AnswerComposer.tsx` | 없음 |
| ARC-02b | 3D 블록을 골랐을 때 카드 | `/archive`, `archive/blocks/BlockView.tsx` | ✅ 시안: 02a `165:8418` · 02b `165:8452` (부품 `block-modal-3d` `140:4296`) |
| REC-07a-④ · 09-④ | 리마인드 제안 상자 | 저장 완료·경험 상세, `notifications/screens/ReminderPrompt.tsx` | 없음 |
| — | 분석 카드 (잠김 포함) | 홈, `analysis/screens/AnalysisCard.tsx` | ✅ 시안: 잠김 `165:7745` · 열림 `165:8045` |

**숫자**: 앱 화면 38 = 시안 있음 **2**(홈·보관소) + 기획 와이어만 **20** + 아무것도 없음 **16**. 시안 프레임은 보이는 것 20개(홈 7·보관소 13) + 숨긴 것 3개(ARC-03b).

## 3. 앱에 없고 피그마에만 있는 것

| 프레임 | 노드 | 왜 앱에 없나 |
|---|---|---|
| CC-01·02·03 커피챗 신청·완료·받은 신청 | `3:1410`·`3:1634`·`3:1656` | 커피챗은 2순위 (루트 CLAUDE.md 13장) |
| PUB-03·03a 인증·증빙 | `3:1907`·`3:2064` | 나중에 |
| VAL-01 내 경험이 닿은 곳 | `3:1942` | 기획·서버 대기 |
| REC-01c 새 활동 등록 | `3:860` | 11/18 에 없앰 |

7개 모두 기획 와이어이고 시안은 아니다. 이 밖에 주석에만 나오고 프레임이 없는 화면: **메모하기**, **해봤어요 → 경험 연결**, **삭제 확인 창**.

숨긴 프레임: ARC-03b (고정 영역을 옆으로 넘기는 2번 시안, `165:8226`·`165:8250`·`165:8274`). 메모(`175:2570`)에 "1번 시안으로 진행하되, 고정이 너무 길어지지 않게 하는 방법을 생각해봐야 할 듯(접어두기 / 칩)" → **만들지 않는다**.

토큰 JSON 에 없는 것: 색 스타일 `gradient/blue-neutral`·`neutral-blue`·`brown-neutral` (Foundation `90:1576`·`90:1581`·`90:1584`). 홈 시트 바탕에 `blue`·`brown` 그라데이션이 쓰인다. blue-neutral 에 연결된 색은 blue/200·neutral/100·neutral/300 (이 중 어느 것이 그라데이션 색인지, 방향·위치 값은 MCP 가 안 줌 → M-13).

## 4. 화면 ID 가 서로 안 맞는 곳

프레임 이름은 아래처럼 겹치거나 주석과 다르다. **앱에서는 노드 번호로 가리킨다** (M-12).

- `HOME-01b` 가 둘: 최근 경험 고름(`165:7817`)과 분석 잠금 해제(`165:8000`). HOME-⑦ 주석은 잠금 해제를 `HOME-01a` 라고 부름
- 담은 질문 프레임은 `ARC-04`, ARC-① 주석은 `ARC-02` (기능명세·코드도 ARC-02)
- HOME-③ 주석의 "기록하기(ARC-01)" → REC-01 로 보임
- 주석 번호 HOME-⑥ 이 최근 기록·질문·더보기에 같이 쓰임

## 5. 동작

### 5.1 두 시안에 같이 있는 것
- 아래 탭바는 떠 있는 알약 모양. 순서 홈 · 내 경험 · 탐색 · 프로필
- 빨간 버튼 = 기록 추가 (홈은 글자 있는 버튼, 보관소는 오른쪽 위 ＋)
- 질문 유형 색: 해볼 것 노랑 · 상상해보기 보라 · 해봤어요 파랑. 블록 태그: 미완성 갈색 · 완성 파랑
- 흐림을 쓰는 곳: 알림 시트 뒤 화면 전체, 3D 탑이 머리말을 지나는 부분, 리스트 맨 아래 탭바 뒤

### 5.2 화면별 디자이너 주석 요약 (검은 박스)

**홈 (`165:7541`)**

| 주석 | 내용 |
|---|---|
| ① 알림 아이콘 | 알림 있음/없음 두 모양. 누르면 알림함 |
| ② 알림 카드 | 확인하지 않은 알림 중 1개만(새 질문·답변 등) 시트로. 누르면 QA-01 |
| ③ 기록 추가하기 | 누르면 기록하기. 시트가 열리면 버튼도 위로 같이 올라감. '정리 보기' 바로가기는 탭바에 있어서 뺌 |
| ④ 요일별 기록 | 이번 주 요일별 체크 |
| ⑤ 미뤄둔 경험 | 쓰다 만 기록 + 이번 주 안 쓴 진행 중 활동 = 색 없는 나무 블록, 위에 '미완성'·제목 태그. 누르면 시트: 진행 중 → 추가 기록, 쓰다 만 것 → 이어서 쓰기 |
| ⑥ 가장 최근 기록 | 색칠된 블록, 아래에 '완성'·제목 태그. 누르면 질문 시트 |
| ⑥ 생각해볼 질문 | 최근 기록에서 해볼 것 1 + 상상해보기 1. 손잡이나 블록 바깥을 누르면 닫힘 |
| ⑥ 질문 카드 | 글을 누르면 QA-01 · 별 = 담기/해제 · ⋯ = 메뉴. 해볼 것: 관련 경험 보기(EXP-01)·메모하기·해봤어요(→ 경험 연결) / 상상해보기: 메모하기만 |
| ⑦ 분석 잠김 | 기록 3개 미만이면 잠김, ANA-01 못 들어감. 3개부터 열림 |
| ⑨ 분석 결과 | 대표 패턴 카드 1개. 누르면 ANA-01 |
| ⑩ 분석 업데이트 | 마지막 분석 뒤 새 기록이 있을 때만. 누르면 다시 분석 (자동 갱신 없음) |

**보관소 (`165:8059`)**

| 주석 | 내용 |
|---|---|
| ① 머리말 | 내 경험 / 담은 질문. 내 경험에서는 3D ↔ 리스트 전환 |
| ② 정렬 | 최신 기록순(기본) / 장르별 (화면에는 정렬 버튼이 안 그려져 있음) |
| ③ 작성 중 | 색 없는 나무 블록, 배지 3개(상태·공개 범위·장르), '이어서 작성하기'. 3D ⋯ = 공개 설정·삭제. 리스트에서는 '전체' 맨 위. **30일 보관** |
| ④ 고정 | ⋯ 메뉴에서 고정. 정렬과 상관없이 맨 위 |
| ⑤ 3D 탑 | 최대 5개(미완성·최근 4 + 더보기 블록 1). 가만히 두면 천천히 돎. **길게 누르면** 위아래가 벌어지고 회전이 멈추며 카드가 뜸 |
| ⑤ 완성 경험 카드 | 배지 3개, 이 경험에서 나온 질문(개수) → QA-01, 날짜·역할, '자세히 보기' → EXP-02. ⋯ = 수정·추가 기록(진행 중만)·내보내기·공개 설정·삭제 |
| [디자인] 흐림 | 탑을 올려 머리말에 닿으면 그 부분을 흐리게 (더 스크롤할 수 있다는 표시도 겸함) |
| ⑥ 리스트 밀기 | 카드를 왼쪽으로 밀면 수정·고정·삭제 |
| ⑥ 리스트 ⋯ | 추가 기록(진행 중만)·공개 설정·내보내기 (나머지는 밀기) |
| ⑦⑨⑩ 필터 | 전체 / 해볼 것 / 상상해보기 / 해봤어요 |
| ⑧ 질문 메뉴 | 관련 경험 보기·메모하기·해봤어요 (기존 기록 연결 또는 새 기록) |
| ⑨ 메모 | 상상해보기 메모를 같은 카드 아래에 |
| ⑪ 묶음 | 어느 경험에서 나온 질문인지로 묶음, 최대 20개 |

숨긴 주석 4개(`167:2595`·`167:2598`·`167:2601`·`175:2578`)는 읽지 않았다.

### 5.3 지금 앱과 다른 곳 (화면 만들기 전에 정할 것)

| 무엇 | 피그마 | 지금 앱 | 물을 곳 |
|---|---|---|---|
| 질문 글을 누르면 | QA-01 (남의 카드 Q&A) | 질문 상세·관련 경험 `/question/[id]` | M-14 |
| '이 경험에서 나온 질문' | QA-01 | `/experience/[id]/questions` | M-14 |
| '자세히 보기' | EXP-02 (공개 카드 상세) | 내 경험 상세 `/experience/[id]` | M-14 |
| 쓰다 만 기록의 공개 설정 | 있음 | 저장 전이라 공개할 수 없음 | M-14 |
| 고정하는 곳 | 주석 ④는 ⋯ 메뉴, 시안은 밀기에만 | ⋯ 메뉴 | M-14 |
| 3D 탑 개수 | 5개 + 더보기 | 전부 | J-13 |
| 쓰다 만 기록 보관 | 30일 | 7일 | J-05 |
| 활동 상태 배지 | '시작'이 있음 | 진행 중 / 끝 (11/03 회의) | M-14 |
| 요일 순서 | 토~금 | 월~일 (기획 확인 전 임시) | M-14 |
| 홈 알림 시트 | 새 질문·답변 1개 | 없음 (무엇을 띄울지 기획 대기) | 루트 CLAUDE.md 16장 |
| 홈 '더 적어보기', 보관소 '담은 활동' | 없음 | 있음 | M-14 |
