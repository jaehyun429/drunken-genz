# FIGMA_구조 — 화면 ↔ 피그마 프레임

> 위치: `mobile/docs/design/FIGMA_구조.md` · 2026-12-31 · **앱 쪽 칸만 채움** (화면 38개). 피그마 쪽 칸은 P3 2번(구조 파악)에서
> 앱 쪽 기준: `docs/ROUTING.md` 4장 = `src/navigation/screens.ts`. 화면이 바뀌면 ROUTING 먼저

## 1. 피그마 파일

- 파일 `Service-Design` · key `0lHW5ltvzMwYxSTVDyTO2h`
- 받은 링크의 페이지: `73:8166` "🛠️ Screens (Comment)" — 화면 옆에 설명 메모가 붙은 페이지. 지금 보이는 구역은 HOME / 홈화면, ARC / 보관소
- **MCP 응답 원본**은 `docs/design/figma-raw/` 에 저장하고 다시 쓴다 (같은 노드를 또 부르지 않기). 레포가 공개라 **git 에는 안 올림** — 없으면 다시 받아야 함

| 날짜 | 부른 것 | 노드 | 저장한 파일 | 한도에 잡힌 호출 |
|---|---|---|---|---|
| 12/31 | `get_metadata` | `73:8166` | `figma-raw/73-8166_metadata.xml` | 1 |

## 2. 화면 표

- **앱 상태**: `와이어` = 로직 끝, 회색 와이어프레임 (view 만 바꾸면 됨) / `뼈대` = 개발용 간판이거나 응답을 글자로 보여주는 화면
- **상태 프레임**: 로딩·빈 화면·에러·잠김 같은 상태 시안이 있는지
- view 경로는 `src/features/` 아래

| 화면 ID | 화면 | 주소 | 표시 | view | 앱 상태 | 피그마 프레임 (노드) | 상태 프레임 | 시안 |
|---|---|---|---|---|---|---|---|---|
| ❓ | 시작 | `/welcome` | push | `ScreenStub (뼈대)` | 뼈대 | | | |
| ❓ | 로그인·가입 | `/login` | push | `auth/screens/LoginScreen` | 와이어 | | | |
| PRF-⑨ | 프로필 만들기 (닉네임 필수) | `/onboarding/profile` | push | `profile/screens/OnboardingProfileStub` | 뼈대 | | | |
| HOME-01 | 홈 | `/` | 탭 | `home/screens/HomeScreen` | 와이어 | | | |
| ARC-01/03 | 내 경험 (블록/리스트 · 담은 질문 · 내 분석) | `/archive` | 탭 | `archive/screens/ArchiveScreen` | 와이어 | | | |
| ❓ | 탐색 | `/explore` | 탭 | `explore/ExploreScreen` | 와이어 | | | |
| PRF | 내 프로필 | `/profile` | 탭 | `profile/screens/MyProfileScreen` | 와이어 | | | |
| ❓ | 기록 시작 (이어쓰기 확인) | `/record` | 전체 화면 | `record/screens/RecordEntryScreen` | 와이어 | | | |
| REC-01 | 활동 찾기 (상태·활동명·공식 활동·기수) | `/record/activity` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 와이어 | | | |
| REC-02 | 분류 (분야·유형) | `/record/genre` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 와이어 | | | |
| REC-03 | 역할·기간·장소 | `/record/role` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 와이어 | | | |
| REC-04 | 주로 한 일 (칩 1~3 + 보강 80자) | `/record/did` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 와이어 | | | |
| REC-05 | 조건 | `/record/conditions` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 와이어 | | | |
| REC-06 | 상황·감정 | `/record/feelings` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 와이어 | | | |
| REC-07 | 한 줄 | `/record/one-liner` | 전체 화면 | `record/screens/RecordStepScreen + StepFields` | 와이어 | | | |
| ❓ | 저장 완료 | `/record/saved` | 투명 모달 | `record/screens/RecordSavedScreen` | 와이어 | | | |
| ARC-? | 경험 상세 | `/experience/[id]` | push | `archive/screens/ExperienceDetailScreen` | 와이어 | | | |
| REC-08 | 정리 확인 (+ 더 적어보기) | `/experience/[id]/summarize` | push | `record/screens/RecordReviewScreen` | 와이어 | | | |
| ❓ | 이 경험의 질문 | `/experience/[id]/questions` | push | `question/screens/ExperienceQuestionsStub` | 뼈대 | | | |
| PUB-01 | 공개 설정 (범위 → 미리보기·가림 → 확정) | `/experience/[id]/publish` | 모달 | `publish/screens/PublishScreen` | 와이어 | | | |
| ❓ | 회차 기록 | `/experience/[id]/log/new` | 시트 | `archive/screens/LogNewScreen` | 와이어 | | | |
| ❓ | 질문 상세 + 관련 경험 | `/question/[id]` | push | `explore/RelatedScreen` | 와이어 | | | |
| ❓ | 더 적어보기 답하기 | `/question/[id]/answer` | 시트 | `question/screens/QuestionAnswerScreen` | 와이어 | | | |
| EXP-02 | 카드 상세 (Q&A·도움 이유·반응) | `/card/[id]` | push | `cards/screens/CardDetailScreen` | 와이어 | | | |
| QA-02 | 질문 남기기 (전체 화면) · 내 질문 수정 ?edit= | `/card/[id]/ask` | 전체 화면 | `qa/screens/QaAskScreen` | 와이어 | | | |
| QA-03 | 도움이 된 이유 | `/card/[id]/qa/[qaId]/helpful` | 시트 | `qa/screens/HelpfulScreen` | 와이어 | | | |
| ❓ | 남의 프로필 | `/user/[id]` | push | `profile/screens/UserStub` | 뼈대 | | | |
| QA-05 | 신고·차단 | `/report` | 시트 | `qa/screens/ReportScreen` | 와이어 | | | |
| QA-05a | 글 삭제 안내 | `/report/[id]` | push | `qa/screens/DeletedReportScreen` | 와이어 | | | |
| ANA-01 | 분석 | `/analysis` | push | `analysis/screens/AnalysisScreen` | 와이어 | | | |
| ❓ | 알림함 | `/notifications` | push | `notifications/screens/InboxScreen` | 와이어 | | | |
| ❓ | 설정 | `/settings` | push | `settings/screens/SettingsScreen` | 와이어 | | | |
| ❓ | 알림 설정 | `/settings/notifications` | push | `notifications/screens/NotificationSettingsScreen` | 와이어 | | | |
| ❓ | 활동별 리마인드 | `/settings/reminder/[experienceId]` | push | `notifications/screens/ReminderScreen` | 와이어 | | | |
| ACT-01 | 활동 페이지 | `/activity/[id]` | push | `activity/screens/ActivityScreen` | 와이어 | | | |
| EXP-03a | 찾아보기 검색 | `/search` | push | `search/screens/SearchScreen` | 와이어 | | | |
| PRF-⑩ | 프로필 편집 | `/profile-edit` | 모달 | `profile/screens/ProfileEditScreen` | 와이어 | | | |
| ❓ | 내보내기 | `/export` | 모달 | `export/screens/ExportScreen` | 와이어 | | | |

주소 없이 화면 안에서 뜨는 것 (피그마에는 따로 프레임이 있을 수 있음):

| 화면 ID | 무엇 | 어디 | 피그마 프레임 (노드) |
|---|---|---|---|
| EXP-01a·01b·01b-2·01c·01e | 담기 완료 · 이미 해봤어요 2단계 · 관련 경험 없음 · 내 경험 고르기 | `/explore` 시트, `explore/parts.tsx` | |
| QA-01·01a | 카드 Q&A 목록 | `/card/[id]` 안, `qa/screens/QaSection.tsx` | |
| QA-04a | 답변 쓰기 입력창 | `/card/[id]?answerTo=`, `qa/screens/AnswerComposer.tsx` | |
| ARC-02b | 3D 블록을 골랐을 때 카드 | `/archive`, `archive/blocks/BlockView.tsx` | |
| REC-07a-④ · 09-④ | 리마인드 제안 상자 | 저장 완료·경험 상세, `notifications/screens/ReminderPrompt.tsx` | |
| — | 분석 카드 (잠김 포함) | 홈, `analysis/screens/AnalysisCard.tsx` | |
