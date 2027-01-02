# ROUTING.md — 앱 라우팅 설계

> 위치: `mobile/docs/ROUTING.md` · v0.3.26 (2027-01-02, 하영 + Claude)
> 기준 문서: PRD ver.1(11/03~11/14 변경 포함), `docs/API_명세서.md` 제목 v0.3.3·본문 `[v0.3.6]` (main `589823d`), 열린 PR #29·#30·#31·#34, 알림은 main(**#40, 12/27 머지**) 기준, 루트 `CLAUDE.md`
> `ROADMAP.md`는 `mobile/docs/`에 있음 (12/20). `CLAUDE_DESIGN.md`는 P3 전에 `mobile/docs/`에 추가
> 표기: **(서버 미구현)** = 명세엔 있고 main에 없음 → 그 화면은 mock 유지
> **Claude Code: 화면을 만들기 전에 이 문서를 읽는다. 라우트를 추가·변경하면 이 문서를 먼저 고친다.**

---

## 0. 원칙 7개 (이 표의 모든 칸은 이 원칙에서 나왔다)

1. **URL = 화면의 주소.** 모든 화면은 URL 하나로 직접 열 수 있어야 한다. 푸시 알림 10종이 앱 아무 곳으로나 바로 들어오기 때문
2. **URL에는 id만.** 객체를 넘기지 않는다. 화면은 id로 TanStack Query 훅을 불러 스스로 데이터를 가져온다 (캐시에 있으면 즉시 표시) — CLAUDE_DESIGN 9장 12/01 결정
3. **딥링크로 살아남아야 하는 상태만 search param.** (탐색에서 고른 내 경험, 보관소 탭, 관련 경험 필터). 시트 열림·선택한 블록 같은 일회성 UI 상태는 넣지 않는다
4. **라우트 파일은 얇게.** `app/**` 파일은 `src/features/*/screens/*`의 화면을 import해서 내보내기만 한다. 로직·스타일은 features에
5. **인증은 레이아웃 가드로 한 곳에서.** 화면마다 로그인 체크하지 않는다 (`Stack.Protected`)
6. **상세 화면은 탭 위에 하나만.** 카드 상세·경험 상세·질문 상세는 어느 탭에서 와도 같은 라우트 (탭마다 복제하지 않음)
7. **라우트 이름은 순서가 아니라 의미로.** `record/step-4` ❌ → `record/did` ✅ (단계 순서는 기획이 바꿀 수 있음)

URL 규칙: 영어 소문자 kebab-case, 명사, 복수형 안 씀 (`/card/[id]`), 동작은 하위 경로 (`/card/[id]/ask`).

---

## 0.5 뼈대 1차 범위 — 12/19 하영 결정

- **디자인 0.** 모든 화면은 `<ScreenStub>` 하나로 그린다: 화면 ID·이름·받은 params·데이터 출처를 글자로 보여주고, 이 문서 2장 흐름의 **나가는 길을 버튼으로** 단다. 결과물 = 눌러서 돌아다닐 수 있는 흐름 지도. 디자인이 오면 stub 자리에 화면을 끼운다
- **로그인은 건너뜀.** 앱은 "이미 로그인했다"고 보고 시작한다. `(auth)`·`onboarding` 라우트는 파일만 두고, 가드는 개발용 가짜 세션 `EXPO_PUBLIC_DEV_SESSION` 으로 정한다: `0` = 로그아웃 → `(auth)` / `1` = 세션+프로필 → `(app)` (기본) / `no-profile` = 세션만 → `onboarding`. 세 가드를 다 눌러볼 수 있게 셋을 둔다. 값을 바꾸면 `npx expo start -c` 로 다시 켠다 (`EXPO_PUBLIC_*` 는 번들에 박힘). 로그인이 붙으면 가드 조건만 바꾼다
  - **가짜 세션은 mock 단계까지만.** 실제 데이터(ROADMAP P2)부터는 RLS가 진짜 JWT로 사용자를 가리므로: 팀 Supabase에 이미 있는 **확인용 사용자 중 "하영" 계정에 비밀번호를 걸어 재사용**(재현에게 요청) → `__DEV__`에서 `signInWithPassword` → 그 계정에 `profile` 행 확인. 계정 정보는 커밋 안 하는 `.env.local`, 배포 빌드엔 넣지 않음
  - **(12/26 하영 결정) 진짜 로그인은 `EXPO_PUBLIC_DEV_SESSION=real` 일 때만.** `real` = 진짜 Supabase 세션(`__DEV__` 에서 테스트 계정 자동 로그인, P2-T3) + 그 세션의 `profile` 행으로 가드. `0`·`1`·`no-profile` 은 지금처럼 가짜 세션 + mock 저장소 (웹 시나리오·서버 없는 작업용). 값이 비었거나 모르는 값이면 `1` (기본값 + 경고)
- **시작점은 홈(`/`).** 홈의 나가는 길부터 뚫고, 나머지 화면으로 넓힌다
- **데이터 연결 0.** 훅은 mock을 돌려준다. 실제 연결은 ROADMAP P2
- 3D는 이번 범위 밖. 홈·보관소 stub 안에 "3D 자리" 박스만 둔다
- 뼈대 1차는 Expo Go로도 돈다. 푸시·딥링크 확인은 개발 빌드 (R-6)

## 0.6 환경 (P2 실제 연결부터)

| 변수 | 내용 |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | 팀 Supabase. anon 키만 (`service_role` 금지) |
| `EXPO_PUBLIC_API_URL` | FastAPI 주소 (아래 중 하나) |
| `EXPO_PUBLIC_DEV_SESSION` | `real` 진짜 Supabase 로그인 / 가짜 세션 `0` 로그아웃 / `1` 세션+프로필 / `no-profile` 세션만 (0.5) |
| `EXPO_PUBLIC_DEV_LOGIN_EMAIL`, `EXPO_PUBLIC_DEV_LOGIN_PASSWORD` | 테스트 계정 (`real` 일 때 자동 로그인). `.env.local` 에만, 커밋 금지. **`__DEV__` 에서만 읽음** — `src/auth/devLogin.ts` 한 파일, 다른 곳은 lint 로 막고 `npm run check:secrets` 가 배포용 번들(웹·안드로이드)에 값이 없는지 검사 (P2-T3) |

서버 후보 (배포 주소는 **미정**, 이슈 #43):
1. **재현 확인용 서버 (12/27 지금 쓰는 것)** — 재현 맥 + ngrok, 주소 끝에 `/team` 경로가 붙음 (주소는 재현에게, `.env.local` 에만). **재현 맥이 꺼지면 서버도 꺼짐 → 그땐 `NETWORK` 가 정상.** 팀 DB 를 보고 Vault 도 채워져 있어 **기록 저장·수정·regenerate 마다 Claude 호출(비용)** — 하영 OK 없이 real 로 하지 않는다. 웹(localhost)은 서버 CORS 허용이 있어야 함 (12/27 막힘, 재현에게 요청)
2. **내 맥에서 로컬 서버** — `server/README.md` 대로 (`uvicorn … --port 8080`). 조건:
   - `DATABASE_URL`은 **팀 Supabase** (로컬 Docker DB 쓰면 앱이 직접 읽는 데이터와 갈라짐)
   - LLM은 vLLM 대신 Anthropic OpenAI 호환 주소 + `claude-haiku-5-5` (`LLM_DISABLE_THINKING=0`, `LLM_DETERMINISTIC=0`)
   - 임베딩은 `EMBED_BACKEND=local`
   - 저장 직후 질문 생성 웹훅은 내 로컬로 안 옴 (Vault에 등록된 주소로 감) → 5분 sweep이 대신 만듦. **확인용 서버도 같은 DB를 sweep 하므로 둘을 동시에 켜면 같은 경험을 두 서버가 집으려 할 수 있음** → 재현에게 확인 (8장)

---

## 1. 진입점

| # | 진입점 | 도착 |
|---|---|---|
| E1 | 앱 첫 실행 (로그인 안 됨) | `/welcome` |
| E2 | 로그인됨 + 프로필 없음 | `/onboarding/profile` |
| E3 | 로그인됨 + 프로필 있음 | `/` (홈) |
| E4 | 하단 탭 4개 | `/` · `/archive` · `/explore` · `/profile` |
| E5 | 홈 바로가기 "기록하기" | `/record` |
| E6 | 푸시 알림 탭 (앱 꺼짐 / 백그라운드 / 앞) | 5장 딥링크 표 |
| E7 | 알림함 항목 | 5장 딥링크 표와 같음 |
| E8 | 로컬 알림 (임시저장만. 리마인드는 서버 푸시) | 5장 |
| E9 | 공유 링크 | **없음 (MVP)**. 내보내기는 PDF |

## 2. 핵심 흐름 (화면 → 화면)

| # | 흐름 | 경로 |
|---|---|---|
| F1 | 가입 | `/welcome` → `/login` → `/onboarding/profile` → `/` |
| F1b | 비밀번호 찾기 (01/02) | `/login?mode=reset`(이메일) → 재설정 메일 → 링크 `drunkengenz://reset-password?code=` → `/reset-password`(새 비밀번호) → `/` |
| F2 | 기록 | `/` → `/record`(activity → genre → role → did → conditions → **feelings, 여기서부터 저장 가능** → one-liner) → `/record/saved`(공개 범위) → (익명 고르면) `/experience/[id]/publish?start=preview` / (나만 보기) (한 줄·보강 썼으면) `/experience/[id]/summarize` → `/experience/[id]` |
| F3 | 질문 → 남의 경험 | `/explore?experienceId=` → `/question/[id]` → `/card/[id]` → `/card/[id]/ask` |
| F4 | 공개 | `/archive` → `/experience/[id]` → `/experience/[id]/publish` → 완료 후 `/experience/[id]` · (01/02) 저장 직후: `/record/saved` → `/experience/[id]/publish?start=preview` |
| F5 | 회차 기록 | 푸시 리마인드 → `/experience/[id]/log/new` → 저장 → `/experience/[id]` · **(01/02 결정, DB·서버 대기)** 첫 회차에 공개 범위 + "다음 회차도 같은 범위", 공개면 저장할 때마다 회차 미리보기를 거침. 회차 미리보기 주소는 서버 API 가 정해지면 추가 (B-15) |
| F6 | 분석 | `/` 분석 카드 → `/analysis` → 근거 탭 → `/experience/[id]` |
| F8 | 공식 활동 둘러보기 (12/28) | `/search` 공식 활동 행·장르로 둘러보기·혹시 이 활동인가요 → `/activity/[id]` → 후기 `/card/[id]` · Q&A `/card/[id]?qa=` · 비슷한 활동 `/activity/[otherId]` · 해봤어요/먼저 남기기 → `/record/activity` (공식 활동 미리 선택) |
| F7 | 받은 질문에 답 | 푸시 → `/card/[myId]?qa=` → 답변 달기 → `/card/[myId]?answerTo=<qaId>` (화면 안 상태: 아래 입력창 + 그 질문으로 스크롤·강조, 12/29) |

## 3. 네비 계층

```
app/
├─ _layout.tsx                    Root Stack: 폰트·SafeArea·테마·QueryClient·Auth Provider, 알림 응답 리스너
├─ +not-found.tsx
│
├─ (auth)/                        Stack.Protected guard = !session
│   ├─ welcome.tsx
│   └─ login.tsx                  (가입 = 로그인 화면 안의 분기, 방식은 TODO(기획))
│
├─ onboarding/                    Stack.Protected guard = session && !profile
│   └─ profile.tsx
│
├─ (app)/                         Stack.Protected guard = session && profile
│   ├─ _layout.tsx                Stack. unstable_settings.initialRouteName = '(tabs)'  ← 딥링크 뒤로가기용
│   ├─ (tabs)/
│   │   ├─ _layout.tsx            Tabs + 커스텀 TabBar (탭 순서: 홈 / 내 경험 / 탐색 / 프로필, PRD 11/03)
│   │   ├─ index.tsx              홈
│   │   ├─ archive.tsx            내 경험(보관소)
│   │   ├─ explore.tsx            탐색
│   │   └─ profile.tsx            내 프로필
│   │
│   ├─ record/                    기록 플로우 — fullScreenModal 로 띄우는 Stack
│   │   ├─ _layout.tsx            draft 스토어 연결, 닫기 = "임시저장하고 나갈까요?"
│   │   ├─ index.tsx              → 이어쓰기 확인 후 activity 로 redirect
│   │   ├─ activity.tsx · genre.tsx · role.tsx · did.tsx
│   │   ├─ conditions.tsx · feelings.tsx · one-liner.tsx
│   │   └─ saved.tsx              저장 완료 (transparentModal)
│   │
│   ├─ experience/[id]/           내 경험 — 탭 위에 push
│   │   ├─ index.tsx · summarize.tsx · questions.tsx · publish.tsx
│   │   └─ log/new.tsx
│   ├─ question/[id]/  index.tsx · answer.tsx
│   ├─ card/[id]/      index.tsx · ask.tsx (full) · qa/[qaId]/answer.tsx (옛 주소 → ?answerTo= replace) · qa/[qaId]/helpful.tsx
│   ├─ user/[id].tsx
│   ├─ analysis.tsx
│   ├─ notifications.tsx
│   ├─ profile-edit.tsx
│   ├─ settings/       index.tsx · account/index.tsx · account/delete.tsx · publish-default.tsx · notifications.tsx · reminder/[experienceId].tsx (formSheet)
│   ├─ search.tsx                 찾아보기 검색 (PR #31, R-7)
│   ├─ activity/[id].tsx          활동 페이지 ACT-01 (12/28 하영 OK)
│   ├─ export.tsx
│   ├─ report.tsx                 formSheet (?targetType=&targetId=)
│   └─ report/[id].tsx            글 삭제 안내 QA-05a (12/29)
│
├─ reset-password.tsx             새 비밀번호 (가드 없음 — 로그인 전·후 모두 메일 링크로 열림, 01/02)
└─ dev/gallery.tsx · lab3d.tsx   __DEV__ 에서만
```

**상세 화면을 탭 밖(루트 Stack)에 둔 이유**: 원칙 6. 탭마다 Stack을 두면 `card/[id]`가 탐색 탭·홈 탭·알림에서 각각 다른 주소가 되고, 딥링크가 어느 탭에 열려야 할지 애매해진다. 대가는 **상세 화면에서 하단 탭바가 사라지는 것**. 시안에서 상세 화면에도 탭바가 보이면 이 결정을 다시 본다 → R-1

---

## 4. 라우트 표

표시 방식: `tab` 탭 / `push` 기본 / `modal` 아래에서 올라옴 / `full` 전체 화면 모달 / `sheet` formSheet / `overlay` 투명 모달
데이터: **DB** = Supabase 직접 (내 데이터, RLS) / **API** = FastAPI / **로컬** = 폰 저장소
디자인: ✅ 시안 있음 / 🟨 일부 / ⬜ 없음(레이아웃만, 색·아이콘 금지 — CLAUDE.md 13장) / ❓ 확인 필요

### 4.1 인증·온보딩

| 화면 ID | 화면 | URL | 표시 | params | 데이터 | 뒤로가기 | 디자인 |
|---|---|---|---|---|---|---|---|
| ❓ | 시작 | `/welcome` | push | — | — | 앱 종료 | ❓ |
| ❓ | 로그인·가입·재설정 메일 받기 | `/login` | push | `?mode=reset` (01/02, 비밀번호 찾기 상태로 열기) | Supabase Auth | `/welcome` | ❓ |
| ❓ | 새 비밀번호 (01/02) | `/reset-password` | push | `?code=` (메일 링크가 붙임, 한 번만 씀) · `?error_code=` (만료·이미 쓴 링크) | Supabase Auth `exchangeCodeForSession` → `updateUser` | `/` | ❓ |
| PRF-⑨ | 프로필 만들기 (닉네임 필수) | `/onboarding/profile` | push | — | DB `profile` insert | 없음 (로그아웃 버튼만) | ❓ |

### 4.2 탭

| 화면 ID | 화면 | URL | params | 데이터 | 디자인 |
|---|---|---|---|---|---|
| HOME-01 | 홈 (나가는 길: 3D 블록 → `/experience/[id]` · 미뤄둔 경험 중 **쓰다 만 기록 → `/record`(폰 임시저장 이어쓰기)**, **이번 주 안 쓴 진행 중 활동 → `/experience/[id]/log/new`** · 질문 카드 → `/question/[id]` · 질문 더보기 → `/explore?experienceId=` · 분석 카드 → `/analysis` · 알림 → `/notifications` · 기록하기 → `/record`) | `/` | — | DB `experience`·`experience_log`(주간 체크·미뤄둔 경험) · DB `question` 2개 · DB `notification` 안 읽은 수 · DB `analysis_run`·`analysis_pattern` + 기록 수 (분석 카드: 저장된 결과만, **`POST /analysis` 안 부름 — Claude 안 불림**, 12/28) · 로컬 draft | 🟨 |
| ARC-01/03 | 내 경험 (블록/리스트 · 담은 질문 · 내 분석) | `/archive` | `?view=block\|list` `?section=experiences\|questions\|helpful` (helpful = 도움이 된 경험, ARC-03, 01/02 하영 OK) | DB `experience` (cursor 20) · DB `question` `saved=true` · DB `analysis_pattern` (`feedback in (yes,edit) and not hidden`) | 🟨 ⛔D-09 |
| ❓ | 탐색 | `/explore` | `?experienceId=` (고른 내 경험) `?mode=questions\|cards` | DB `experience`(내 경험 고르기) · DB `question` + `question_batch` · API `GET /cards?genre=&role_filter=&cursor=` | ❓ |
| PRF | 내 프로필 | `/profile` | — | DB `profile` (명세 1.7). 내 공개 카드 목록은 TODO(소윤). 남의 프로필과 **컴포넌트는 같게, 훅은 따로** (`useMyProfile` / `useUserProfile(id)`) | ❓ |

### 4.3 기록 플로우 `/record/*` (full)

| 화면 ID | 화면 | URL | 필수 | 데이터 |
|---|---|---|---|---|
| REC-01 | 활동 찾기 (상태·활동명·공식 활동·기수) | `/record/activity` | ✅ | API `GET /activities/search` · 공식 활동 고르면 2단계에 분야 **추천만** (자동 선택 안 함 — 지은님 프로토타입 REC-02-①, 12/27) · ~~`GET /activities/{id}/orgs`~~ 운영기관 빠짐 (12/7 회의, PR #29 → `has_orgs` 늘 false). 운영기관 칸 안 만듦 |
| REC-02 | 분류 (분야·유형) | `/record/genre` | ✅ | 로컬 칩 상수 |
| REC-03 | 역할·기간·장소 | `/record/role` | ✅ | — |
| REC-04 | 주로 한 일 (칩 1~3 + 보강 80자) | `/record/did` | ✅ 목록 칩 1개 이상 | — |
| REC-05 | 조건 | `/record/conditions` | | — |
| REC-06 | 상황·감정 | `/record/feelings` | ✅ 상황 목록 칩 1개 이상 (기타 분야는 직접 입력 1개 이상) · **저장 버튼 등장** | — |
| REC-07 | 한 줄 | `/record/one-liner` | | — |
| ❓ | 저장 완료 | `/record/saved` (overlay) | | 저장: DB `experience` insert **한 번** · 진행 중이면 리마인드 제안(REC-07a-④) — '받기' 때 푸시 권한 요청 처음 한 번 (CLAUDE.md 11장 '맥락 있을 때', 12/29 하영) |

- 모든 단계 params: `?editId=` (있으면 수정 모드. 저장은 `update ... eq(updated_at)` → 0행이면 `VERSION_CONFLICT`)
- 상태: **draft 스토어**(Zustand + AsyncStorage persist, 7일). 단계 화면은 스토어만 읽고 쓴다. 서버 저장은 `saved`로 갈 때 한 번
- **수정 모드는 draft와 칸을 따로 쓴다** (`newDraft` / `editDraft`). 같은 칸을 쓰면 쓰다 만 새 기록(폰 임시저장)을 덮어씀. 수정 모드는 persist 하지 않고, `record/index`의 "이어서 쓸까요?"도 건너뛴다
- **저장 버튼은 6단계부터** (01/02 지은 결정 — 상황이 필수가 됨). 4단계 "저장하기"·5단계 "지금 저장하기"는 없앰. 수정 모드는 전처럼 어느 단계에서든 저장. ~~4단계 이후 어느 단계에서든 저장~~
- 저장 후 이동: 한 줄·보강이 있으면 `/experience/[id]/summarize`, 없으면 `/experience/[id]` (`router.replace`, 기록 모달은 닫힘 → 뒤로가기로 기록 화면에 안 돌아감)
- **(12/27 하영) 저장 완료 `/record/saved`** = 저장한 기록 요약 + 나가는 길 **홈으로(`/`) · 경험 보기(`/experience/[id]`) · 더 수정하기(`/record/activity?editId=`) · (한 줄·보강을 썼으면) 정리 확인(`/experience/[id]/summarize`)** · (진행 중, 12/29) 리마인드 요일·시간 바꾸기(`/settings/reminder/[experienceId]`) · **(01/02) 공개 범위에서 익명을 고르면 공개 미리보기(`/experience/[id]/publish?start=preview`)**, 이미 공개 중이면 공개 설정. 뒤로가기·제스처 = 홈으로 (기록 단계로 돌아가지 않음 — 이미 비워진 draft 로 돌아가 저장이 막히던 문제). 모든 나가는 길은 기록 모달 전체를 닫고 이동
- 단계별 라우트를 고른 이유 → R-2

### 4.4 내 경험

| 화면 ID | 화면 | URL | 표시 | params | 데이터 | 디자인 |
|---|---|---|---|---|---|---|
| ARC-? | 경험 상세 (수정·추가 기록·내보내기·공개 설정·삭제·질문 보기) | `/experience/[id]` | push | id | DB `experience` · DB `experience_log` · API `POST /flow-summary` **(서버 미구현)** · API `GET /publish/status/{id}` ("다시 공개할까요?") | ❓ |
| REC-08 | 정리 확인 (+ 더 적어보기) | `/experience/[id]/summarize` | push | id | API `POST /summarize` **(서버 미구현)** (503이면 조용히 `/experience/[id]`로) · DB `experience` `ai_tags` update | ❓ |
| ❓ | 이 경험의 질문 | `/experience/[id]/questions` | push | id | DB `question`·`question_batch`(준비 중·실패) · API `/questions/regenerate`·`/retry` | ❓ |
| PUB-01 | 공개 설정 (범위 → 미리보기·가림 → 확정) | `/experience/[id]/publish` | modal | id · `?start=preview` (01/02, 저장 직후 — 범위 고르기를 건너뛰고 미리보기부터) | API `/publish/preview`·`/confirm`(409 STALE 처리)·`/settings`·`/unpublish` | ❓ |
| ❓ | 회차 기록 | `/experience/[id]/log/new` | sheet | id | DB `experience_log` insert. **id는 화면이 열릴 때 앱이 UUID 생성** (재전송 중복 방지). **끝난 경험(`status = done`)은 회차 "추가·수정"만 RLS가 거부, 보기·지우기는 됨** (소윤 12/27 확인) → 이 화면은 열릴 때 먼저 확인하고 "끝난 활동이에요" 표시. 경험 상세의 회차 목록·지우기는 끝난 경험에서도 그대로 | ❓ |

### 4.5 질문

| 화면 ID | 화면 | URL | 표시 | params | 데이터 |
|---|---|---|---|---|---|
| ❓ | 질문 상세 + 관련 경험 | `/question/[id]` | push | `?filter=all\|same_role\|different_role\|genre:{분야}` | DB `question` (담기·메모·해봤어요·`notify_on_related`) · API `POST /related` · `related_new` 끄기 |
| ❓ | 더 적어보기 답하기 | `/question/[id]/answer` | sheet | id | API `POST /questions/{id}/answer` |

- (12/27) `/question/[id]` = 지은님 프로토타입 EXP-01d "관련 경험 더보기". 탐색 시트(EXP-01a 담기 완료·01b·01b-2 이미 해봤어요·01e 내 경험 고르기)는 주소 없이 `/explore` 화면 안 시트. "새 기록 남기기"(01b-③)는 주소 param 없이 draft 칸으로 질문을 넘겨 `/record/activity` 로
- `type = write_more` 질문으로 `/question/[id]`에 들어오면 → `/question/[id]/answer`로 redirect (`/related`가 400이라서)
- 모르는 `type`이면 "지금은 볼 수 없는 질문이에요"

### 4.6 남의 카드

| 화면 ID | 화면 | URL | 표시 | params | 데이터 |
|---|---|---|---|---|---|
| EXP-02 | 카드 상세 (Q&A·도움 이유·반응) | `/card/[id]` | push | `?qa=` (그 Q&A로 스크롤) · `?answerTo=<qaId>` (내 카드: 답변 쓰기 상태 QA-04a — 아래 입력창 + 그 질문 스크롤·강조, 12/29. 남의 카드면 무시) · `?fromQuestion=<questionId>` (탐색 질문에서 왔을 때 "내 질문과 이어져요" 배너, EXP-02-①. 내 질문이 아니거나 없으면 배너 없음) | API `GET /cards/{id}` · API `POST /reactions` · 내 카드면 `is_mine` → "내 카드예요". Q&A '답변을 기다리고 있어요' 옆 **'비슷한 경험 보기 ›'** (QA-01-②): `/search?q=<공식 활동 이름, 없으면 분야>` — 임시 TODO(기획). 카드 응답에 공식 활동 id 가 없어 `/activity/[id]` 로 못 감 (명세_차이 B-21) (12/29) |
| QA-02 | 질문 남기기 (전체 화면, 12/29) | `/card/[id]/ask` | full | id · `?edit=<qaId>` (내 질문 수정, 답변 전만) | API `POST /pii-check` → 연락처 있으면 "지우고 보낼까요?" → `POST /qa` / 수정 `PATCH /qa/{id}` (429 `QA_DAILY_LIMIT`·`QA_PER_CARD_LIMIT`, `WRITE_RESTRICTED`, **403 = 질문 받기 꺼짐 → 이 화면 안에서 안내**, 6장 예외) |
| QA-04a | 답하기 (카드 주인만) | ~~`/card/[id]/qa/[qaId]/answer` modal~~ → **`/card/[id]?answerTo=<qaId>`** (화면 안 상태, 12/29 하영) | — | id, qaId | 옛 주소는 알림 딥링크 호환용으로 `/card/[id]?answerTo=` 로 replace (6장). API `POST /qa/{id}/answer` (다시 보내면 수정 '수정됨') · `DELETE /qa/{id}/answer` |
| QA-03a | 카드 도움이 된 이유 (도움이 됐어요를 누른 뒤, 건너뛰기 가능) | `/card/[id]/helpful` | sheet | id | API **(서버 미구현)** — real 은 '준비 중'. 답변 👍 의 `/card/[id]/qa/[qaId]/helpful`(QA-03)과 다른 것: 카드 쪽만 담기 (POL-36). 내 카드·아직 안 누른 카드면 화면 안에서 안내 |
| QA-03 | 도움이 된 이유 | `/card/[id]/qa/[qaId]/helpful` | sheet | id, qaId | API `POST /qa/{id}/helpful` (409 `HELPFUL_ALREADY_SENT` — 서버는 답변마다 1번, 명세는 1카드 1회 → 명세_차이 B-19) |
| ❓ | 남의 프로필 | `/user/[id]` | push | id | API `GET /profiles/{id}` **(서버 미구현)**. **id가 나면 `/profile`로 replace**. 베타는 프로필 공개가 없어서 카드 목록이 늘 빈 상태 → 빈 상태 화면 필수 |
| QA-05 | 신고·차단 | `/report` | sheet | `?targetType=&targetId=` — `qa_question`·`qa_answer`(targetId = qaId) · `card`(카드 id) · `user`(**그 사람의 카드 id** — 익명이라 앱은 사람 id 를 모름, 서버가 찾음) · `ai_question`(내 질문 id). 뒤의 셋은 01/02 추가, **서버 미구현 → real 은 '준비 중'** (명세_차이 B-29·B-30) | API `POST /reports` `{qa_id, target, reason, note, block}` → 성공 시 이전 화면 닫고 카드 상세 갱신 (내 화면에서 바로 숨김) |
| QA-05a | 글 삭제 안내 | `/report/[id]` | push | id (`report_id`) | API `GET /reports/{id}` (지워진 글·사유·인정된 신고 횟수, 신고자는 안 보임). 내 글이 삭제된 신고만, 아니면 404 → 화면 안 안내 |

### 4.7 분석·알림·설정·기타

| 화면 ID | 화면 | URL | 표시 | params | 데이터 |
|---|---|---|---|---|---|
| ANA-01 | 분석 | `/analysis` | push | — | API `POST /analysis`·`/analysis/feedback`. 잠김이면 화면 안에서 잠김 상태 (redirect 안 함) |
| ❓ | 알림함 | `/notifications` | push | — | DB `notification` (cursor=created_at, `read`만 update) |
| ❓ | 설정 | `/settings` | push | — | 메뉴만: 알림 설정 · 공개 기본값 · 계정 · 약관·처리방침 → 웹 (`constants/links.ts`, 주소가 없으면 안 보임) · 앱 버전 |
| SET-01 | 계정 | `/settings/account` | push | — | 세션의 로그인 이메일 · 로그아웃(`push_device` delete) · 회원 탈퇴 → SET-01a. 탈퇴 줄은 `repos.account.canDelete` 일 때만(지금은 삭제 요청 주소가 있을 때). 학교 메일 인증 줄은 기능이 생길 때까지 숨김 |
| SET-01a | 탈퇴 확인 | `/settings/account/delete` | push | — | 사라지는 것 안내 · 내보내기(`/export`) · 탈퇴 = `repos.account.deleteAccount()` (지금은 요청 웹 페이지, 서버 API 가 생기면 바로 삭제 → 로그아웃, B-28). 주소로 바로 들어왔는데 탈퇴를 쓸 수 없으면 화면 안 안내 (redirect 안 함) |
| SET-02 | 공개 기본값 | `/settings/publish-default` | push | — | 로컬 `repos.publishDefault` (기기 저장, B-24): 기록마다 묻기(없음) · 나만 · 익명 · 프로필(학교 인증 전 잠김). 이미 쓴 글은 안 바뀜 |
| NOTI-02 | 알림 설정 | `/settings/notifications` | push | — | DB `notification_setting` **upsert** (행이 없을 수 있음). `types` 키 = 분류 7개 `qa·recommend·reach·reminder·draft·verification·moderation` (증빙은 화면에서 숨김). 방해 금지 칸 없음 (11/24). **들어오는 곳**: 설정, 알림함의 '설정'. 안드로이드 알림 채널 7개 + `default`(기타)는 앱 시작 때 생성 (5장) |
| NOTI-02a | 활동별 리마인드 | `/settings/reminder/[experienceId]` | sheet | experienceId | DB `notification_setting.reminders` (`days` 0=일 … 6=토) |
| ACT-01 · 01a | 활동 페이지 (공식 활동 정보·담기·해봤어요·후기·Q&A / 경험 적음) | `/activity/[id]` | push | id (`official_activity.id`)만. 후기·Q&A 더보기는 화면 안에서 더 불러오기 (주소 없음) | API `GET /activities/{id}/page` (`?group=reviews\|qa&cursor=`) · `PUT·DELETE /activities/{id}/save` (`notify`). Claude 안 부름. **들어오는 곳**: `/search` 공식 활동 행·장르로 둘러보기·혹시 이 활동인가요, 비슷한 활동. **나가는 곳**: 후기 → `/card/[id]`, Q&A → `/card/[id]?qa=`, 비슷한 활동 → `/activity/[id]`, 해봤어요·먼저 남기기 → `/record/activity` (draft 에 공식 활동을 넣고, 주소 param 은 그대로 — 4.3). 없는 id·비공식 → 404 NOT_FOUND 화면 안 안내. 경로(ACT-01-②)·비용·사전 지식은 서버에 없음. 보관소 '담은 활동'(`GET /activities/saved`)은 12/29 부터 `/archive?section=questions` 위 묶음 → 누르면 여기 |
| VAL-01 · VAL-01a | 내 경험이 닿은 곳 (전체 · 카드 하나) | `/reach` | push | `?experienceId=` (있으면 그 카드만 — VAL-01a. 내 카드가 아니면 `<Unavailable />`) | API **(서버 미구현)** — real 은 '준비 중'. 들어오는 곳: 내 프로필 🔒 줄 · 내 카드 하단 "이 경험이 닿은 곳"(EXP-02a) · `saved` 알림 |
| EXP-03a | 찾아보기 검색 | `/search` | push | `?q=&group=` | API `GET /search?q=&group=&cursor=` (PR #31). 최근 검색어 = 로컬. 탐색 탭에서 진입 → R-7 |
| PRF-⑩ | 프로필 편집 | `/profile-edit` | modal | — | DB `profile` update (셋 다 공개하면 "특정될 수 있어요") |
| ❓ | 내보내기 | `/export` | modal | `?ids=` (경험 상세에서 오면 미리 선택) | DB `experience` → 로컬 expo-print → 공유 시트 |
| — | 컴포넌트 갤러리 | `/dev/gallery` | push | — | `__DEV__` 아니면 not-found |
| — | 3D 실험실 | `/dev/lab3d` | push | — | `__DEV__` 아니면 not-found. P5 전 3D 블록 실험 (`feat/3d-lab`), 실험 코드는 `src/three/lab/` |

### 4.8 만들지 않는 라우트 (자리만 알아둠)

커피챗 신청·수락, 학교 메일 인증, 증빙 올리기, 경험 지도, 비교 화면, 사진 공개 — CLAUDE.md 13장. 이 기능으로 가는 버튼·알림은 **라우트를 만들지 않고** `/notifications`나 "곧 열려요" 시트로 처리.
`403 PROFILE_VERIFICATION_REQUIRED` → 공개 화면 안에서 "프로필 공개는 학교 인증 후에 열려요" 안내 (인증 화면 없음).

---

## 5. 딥링크 표 (알림 → 화면)

공통:
- 푸시 data = `{ notification_id, type, payload }`. 아래 표의 payload는 `data.payload`
- 안드로이드 채널: 서버가 푸시에 `channelId` = 분류 이름(`qa·recommend·reach·reminder·draft·verification`)을 싣고, 분류에 없는 type 은 `default`. 앱이 7개(6개 + `default` "기타")를 미리 만든다 — 폰에 없는 채널로 오면 알림이 안 뜸 (`src/navigation/androidChannels.ts`, 12/26)
- 탭하면 `data.notification_id`로 `notification.read = true` (로컬 알림은 id 없음 → 생략)
- **5장 전체가 main 의 알림 코드(PR #40, 12/27 머지) 기준.** 단 Q&A 트리거(`notify_on_qa`)는 `qa` 테이블이 생겨야 붙음 (소윤 미구현) → `new_question`·`answer` 는 아직 안 생김
- 구현 메모: 리스너는 앱이 켜진 뒤 온 알림만 잡는다. **앱이 꺼진 상태에서 알림을 눌러 열린 경우**는 앱 시작 때 마지막 알림 응답(`getLastNotificationResponseAsync` / `useLastNotificationResponse`)을 확인해서 이동 (9장 체크리스트 항목)
- 앱이 꺼져 있다가 열리면 `(app)/_layout`의 `initialRouteName='(tabs)'` 덕에 **뒤로가기 = 홈**
- 로그인 전에 알림을 탭하면 목적지를 기억해 뒀다가 로그인 후 이동. 12/27 부터 일반 링크·딥링크도 같은 장치 (6장)
- 목적지 글이 없어졌으면(404) 화면 안에서 `<Unavailable />` "지금은 볼 수 없는 글이에요" — redirect 하지 않음

| type | payload | 이동 | 비고 |
|---|---|---|---|
| `new_question` | `experience_id, qa_id` | `/card/{experience_id}?qa={qa_id}` | 내 카드 상세 → 답하기 버튼 |
| `answer` | `experience_id, qa_id` | `/card/{experience_id}?qa={qa_id}` | |
| `helpful` | `experience_id, qa_id` (db/009) | `/card/{experience_id}?qa={qa_id}` (12/29 하영 OK) | 작성자 답변에 👍 — 내 카드의 그 Q&A 로. 18:00 발송 |
| `activity_new` | `activity_id, activity_name` (db/012) | `/activity/{activity_id}` (12/29 하영 OK) | 담아둔 활동에 새 경험. 문구는 앱 `inboxText.ts` |
| `saved` | 생성 코드 없음 (재현) | `/reach` (01/02 하영 OK) | 하루치를 합친 "오늘 N명에게 내 경험이 도움이 됐어요"(18:00). 답변 👍 알림 `helpful` 은 전처럼 그 답변으로 |
| `related_found` | `question_ids[]` | 1개: `/question/{id}` · 여러 개: **임시 `/question/{question_ids[0]}`** | 대상은 `notify_on_related` 켠 질문이지 담은 질문이 아님 → 보관소 담은 질문으로 보내면 안 보일 수 있음. 여러 개일 때 목적지 → R-8 |
| `reminder` | `experience_id` | `/experience/{id}/log/new` | **서버 푸시만** (진행 중 활동, 그 주에 회차 기록 있으면 안 보냄). 누를 때 이미 끝난 활동이면 회차 화면이 "끝난 활동이에요" |
| `draft` | — | `/record` | 앱 로컬 알림 (API 3장) → 이어쓰기 확인 |
| `verification` | — | `/notifications` | 기능 없음 |
| `coffeechat_request` · `coffeechat_result` | — | `/notifications` | 2순위, 만들지 않음 |
| `content_deleted` | `report_id, reason` (db/010) | `/report/{report_id}` (12/29 하영 OK) | 글 삭제 안내 QA-05a |
| `report_received`·`report_deleted`·`report_restored`·`write_restricted`·`restriction_lifted` | — | `/notifications` | 알림함에서 문구만 |
| 모르는 type | — | `/notifications` | API 1.4 |

~~방해 금지 묶음 "밤사이 알림 N개"~~ — 11/24 회의로 방해 금지 시간 없앰 (알림 브랜치 v0.3.7)

## 6. 가드·리다이렉트·에러 → 화면

| 상황 | 처리 위치 | 동작 |
|---|---|---|
| 세션 확인 중 (`loading`, real 만) | 루트 레이아웃 | 저장된 세션을 읽는 동안은 **가드를 정하지 않고 로딩 글자만** — 어디로도 보내지 않는다. 끝나면 들어온 주소 그대로 가드가 판단 (12/27, 새로 켤 때 주소를 잃던 문제). 가짜 세션은 loading 없음. 스플래시 모듈 안 씀 |
| 세션 없음 | `Stack.Protected` | `(auth)`만 보임. 막힌 주소로 오면 `/welcome` (`(auth)` `initialRouteName`). **이때 들어온 링크·딥링크 주소는 기억했다가 로그인 뒤 그 주소로** — 5장 "로그인 전 알림 목적지 기억"과 같은 장치(`pendingDestination`)를 일반 링크까지 넓힘 (12/27). `/`·`(auth)`·`onboarding`·개발 런처 주소는 기억 안 함 |
| 세션 있고 `profile` 없음 | `Stack.Protected` | `/onboarding/profile`. 이때는 `/dev/*`도 숨김 — 막힌 주소는 열 수 있는 화면 중 폴더 알파벳 순 첫 화면으로 가서, 안 숨기면 `dev`가 `onboarding`보다 앞 |
| 세션 있고 `profile` 을 **못 읽음** (오프라인 등, 12/29 P6) | 루트 레이아웃 | 온보딩으로 보내지 않음 — 가드를 정하지 않고 "연결을 확인해 주세요 · 다시 시도" (`profileUnknown`). '없음'(온보딩)과 '못 읽음'은 다름 |
| 비밀번호 재설정 링크 (01/02) | `/reset-password` | 가드 밖에 둔다 — 링크를 열면 로그인된 상태가 되어 `(auth)` 안에 두면 비밀번호를 바꾸기 전에 홈으로 넘어감. 로그인 뒤 돌아갈 주소로 기억하지 않음. 코드가 없거나 만료면 화면 안에서 안내 + 메일 다시 받기 |
| API 401 `UNAUTHENTICATED` | API 클라이언트 한 곳 | signOut → 가드가 자동으로 `(auth)` |
| 404 `NOT_FOUND` (비공개·차단·삭제) | 화면 | `<Unavailable />` |
| 403 `FORBIDDEN` | 화면 | `<Unavailable />` (남의 데이터). **예외: `/card/[id]/ask`의 `POST /qa` 403 = 질문 받기 꺼짐 → 화면 안에서 안내** |
| DB 직접 호출 거부 (PostgREST·트리거·check 에러) | 저장소(`src/api`) | `{error:{code}}` 형식이 아님 → 저장소에서 앱 에러 코드로 바꿔 올림. 예: 트리거 메시지 `QUESTION_SAVE_LIMIT`·`FORBIDDEN` → 같은 코드, `experience_log` RLS 거부 → `FORBIDDEN` (회차 화면이 먼저 막으므로 거의 안 남), `profile.nickname` check 위반 → `VALIDATION_FAILED` |
| 503 `AI_UNAVAILABLE` | 화면 | 조용히 넘어감 (정리 확인은 건너뛰고 경험 상세로) |
| 409 `VERSION_CONFLICT` | 기록 수정 | "다른 곳에서 고쳐졌어요" → 다시 불러오기 |
| 기록 중 닫기 | `record/_layout` | draft 남기고 닫기 확인 |
| `/user/{me}` | 화면 | `/profile`로 replace |
| `/card/[id]/qa/[qaId]/answer` (옛 답하기 주소) | 화면 | `/card/[id]?answerTo=[qaId]` 로 replace (알림 딥링크 호환, 12/29) |
| `write_more` 질문 상세 | 화면 | `/question/{id}/answer`로 replace |
| 화면을 그리다 에러 | 루트 레이아웃 (`AppErrorScreen`) | 앱을 죽이지 않고 "문제가 생겼어요 · 다시 시도". 화면 하나면 그 화면만(탭·뒤로가기 그대로), 레이아웃이면 전체. 에러 내용은 `__DEV__` 에서만 (01/02) |
| `__DEV__` 아님 + `/dev/*` | `app/dev/_layout` | not-found |
| `__DEV__` 아님 + `/_sitemap` (라우터가 자동으로 만드는 주소 목록) | `app/_sitemap` | not-found (01/02) |
| `__DEV__` 아님 + 아직 뼈대인 화면 | 화면 | 뼈대를 그리지 않음 — `/explore?mode=cards` 는 그냥 탐색, `/user/[id]` 는 `<Unavailable />` (서버 API 가 생기면 진짜 화면, 01/02) |

에러 code → 문구 매핑은 `src/constants/errors.ts` 한 곳 (CLAUDE.md 14장). 화면은 **에러가 어디서 왔는지(서버/DB) 모른다** — 저장소가 둘 다 같은 `AppError { code }`로 바꿔서 올린다. `VERSION_CONFLICT`도 "0행 갱신"을 보고 저장소가 만든다.

---

## 7. 결정 필요 (하영 확정 → 이 문서 반영)

| ID | 질문 | 추천 | 이유 / 대가 | 상태 |
|---|---|---|---|---|
| R-1 | 상세 화면을 탭 위 루트 Stack에 둘지, 탭마다 Stack을 둘지 | **루트 Stack** | 주소가 하나라 딥링크가 단순. 대가: 상세에서 탭바가 안 보임. 시안 확인 필요 | ✅ 12/19 |
| R-2 | 기록 7단계: 단계별 라우트 vs 한 라우트 + 내부 상태 | **단계별 라우트 + draft 스토어** | 안드로이드 뒤로가기·iOS 스와이프가 단계마다 자연스러움, 단계 화면을 각자 테스트. 대가: 단계 전환 애니메이션은 Stack 기본값에 묶임 (시안에 특별한 전환이 있으면 재검토) | ✅ 12/19 |
| R-3 | 기록 수정 진입: 1단계부터 vs 고칠 단계로 바로 | **고칠 단계로 바로** `/record/{step}?editId=` | 한 칸 고치려고 7단계를 넘기는 건 나쁨. TODO(디자인) | ⬜ |
| R-4 | 탐색 탭 안의 두 흐름(내 경험 → 질문 / 공개 카드 목록) 전환 | **탭 안 세그먼트** (`?mode=questions\|cards`) | 라우트를 늘리지 않음. 시안 보고 확정 | ⬜ |
| R-5 | 이 경험의 질문(`/experience/[id]/questions`)과 탐색 탭 질문 목록을 같은 컴포넌트로 | **같은 컴포넌트, 다른 라우트** | PRD 7.2.1: 세 곳이 같은 질문 | ⬜ |
| R-6 | Expo Go vs 개발 빌드 | **개발 빌드** | 레포 CLAUDE.md 3장에서 확정 (11/09, 푸시 때문). 뼈대 1차는 Expo Go로도 돌지만 푸시·딥링크 확인은 개발 빌드 | ✅ 11/09 |
| R-7 | 찾아보기 검색: 별도 라우트 `/search` vs 탐색 탭 안 모드 | **별도 라우트** | 검색은 입력창·최근 검색어·결과가 있는 독립 화면이고, 뒤로가기로 탐색에 돌아오는 게 자연스러움. 탐색 탭 상태를 안 건드림 | ✅ 12/19 |
| R-8 | `related_found` 여러 개일 때 목적지 | 임시: 첫 질문. 기획 답 후 확정 | 후보: (a) 첫 질문 (b) 탐색 탭에 `related_new` 질문만 모아 보기 (c) 알림함. (b)가 맞지만 화면이 새로 필요 | ⬜ |
| R-9 | 앱 스킴 이름 (`app.json` `scheme`, 딥링크 주소 앞부분) | **임시 `drunkengenz`** | 서비스 이름이 미정(D-08)이라 레포 이름으로. 바꾸면 테스트용 링크만 바뀌고 라우트는 그대로. 배포 전에 서비스 이름으로 교체 | ⬜ |
| R-10 | 앱 식별자: 안드로이드 `android.package` (iOS `ios.bundleIdentifier` 도 같은 문제) | **임시 `com.drunkengenz.app`** | **스토어에 한 번 올리면 못 바꾸는 값** — 바꾸면 다른 앱이 됨(업데이트 안 이어짐, 푸시 토큰·FCM 설정도 새로). 서비스 이름(D-08)이 정해지면 팀 확인 후 확정. 개발 빌드 단계에선 바꿔도 다시 빌드하면 끝 | ⬜ |

## 8. 열린 질문 (기획·디자인)

- 화면 ID `❓`: 기능명세서 1장 화면 목록·피그마 섹션과 맞춰 채울 것 (P0-T2 인벤토리 때)
- 기능명세서 12.3 "화면 아직 없는 것" 9개가 위 표의 어느 행인지 → 디자인 ⬜ 표시
- 가입 방식 (이메일? 소셜?) — `/login` 구성
- ~~`saved`, `helpful` 알림 목적지~~ → ✅ 01/02: `saved` = `/reach`, `helpful` = 그 답변 (5장)
- ~~내 분석 화면이 보관소 섹션인지 `/analysis`와 같은 화면인지~~ → ✅ 01/02 결정 11-1: 보관소 '내 분석' → `/analysis`, 같은 화면 하나
- **`/analysis` 진입점이 홈 분석 카드 하나뿐** — 보관소 '내 분석'에서도 `/analysis`로 가야 하는지 (기획). 홈 카드는 기록 3개 미만이면 잠김이라 그땐 분석으로 가는 길이 없음 (의도된 동작인지 확인 대기). 12/28 부터, 01/02 확정: 보관소 머리말에 '내 분석' → `/analysis` 링크 (`useArchive.openAnalysis`). 정해지면 여기·ARC-03 행 고침
- ~~"내 경험이 닿은 곳"(reach) 화면이 있는지~~ → ✅ 01/02 `/reach` (4.7, J-04)
- 안드로이드 알림 채널 6개 이름·중요도 (재현)
- ~~`jaehyun/notification` 브랜치 머지 시점 (재현) — 5장 확정 조건~~ → #40 으로 12/27 머지
- **배포 위치** (재현, 이슈 #43 — ~~#19~~), 확인용 서버 ngrok 주소, ~~Vault에 등록된 웹훅 주소~~ → 12/27 비어 있음(저장해도 서버 안 부름), 로컬 서버와 확인용 서버가 같은 DB를 동시에 sweep 해도 되는지 (재현)
- 서버 미구현 7개(`/profiles/{id}`·`/summarize`·`/flow-summary`·`/qa`·`/qa/{id}/answer`·`/qa/{id}/helpful`·`/reports`) 일정 (소윤)

## 9. 검증 체크리스트 (뼈대 만든 뒤 직접 눌러보기)

- [ ] F1~F7 흐름을 끝까지 이동, 각 화면에서 뒤로가기 목적지가 3장·4장과 같음
- [ ] 앱 종료 상태에서 5장의 각 알림 URL을 `npx uri-scheme open drunkengenz://card/<id>` 로 열기 → 화면 표시 + 뒤로가기 = 홈 (R-9)
- [ ] 앱 종료 상태에서 실제 알림을 눌러 열기 → 마지막 알림 응답으로 이동 (개발 빌드)
- [ ] 로그아웃 상태에서 딥링크 → 로그인 후 목적지로 이동
- [ ] 없는 id로 `/card/x`, `/experience/x`, `/question/x` → `<Unavailable />`
- [ ] 기록 중 앱 종료 → 재실행 → "이어서 쓸까요?"
- [ ] 기록 저장 후 뒤로가기로 기록 화면에 돌아가지 않음
- [ ] `/user/{내 id}` → `/profile`
- [ ] 화면 파일 중 `supabase`·`fetch`를 직접 import 하는 곳 0개

## 변경 이력

| 날짜 | 변경 |
|---|---|
| 2027-01-02 | v0.3.26 도움이 됐어요 = 담기 (POL-36): `/archive?section=helpful`(ARC-03)·`/card/[id]/helpful`(QA-03a 시트)·`/reach`·`/reach?experienceId=`(VAL-01·01a) 추가. `saved` 알림 → `/reach` |
| 2027-01-02 | v0.3.25 마이페이지 시안: `/settings/account`(SET-01)·`/settings/account/delete`(SET-01a)·`/settings/publish-default`(SET-02) 추가. 로그아웃·계정 삭제를 `/settings` 에서 계정으로 옮김. `/settings/reminder/[experienceId]` 는 주소 그대로 표시만 push → sheet. `/notifications` → `/settings/notifications` 나가는 길. `/profile` → `/analysis`(기록 3개 미만이면 `/record`) |
| 2027-01-02 | v0.3.24 `/report` 의 `targetType` 에 `card`·`user`·`ai_question` 추가 (주소 모양 그대로, real 은 서버 대기). 들어오는 곳: 카드 상세 ⋯, `/question/[id]` ⋯, `/question/[id]/answer` ⋯. `/login` 가입에 [필수] 동의, `/settings` 에 약관·처리방침·계정 삭제(웹, 주소가 있을 때만) |
| 2027-01-02 | v0.3.23 비밀번호 찾기: `/reset-password`(가드 밖) 추가, `/login?mode=reset`, F1b 흐름. 돌아오는 주소 `drunkengenz://reset-password` 는 Supabase Redirect URLs 에 있어야 함 (재현) |
| 2027-01-02 | v0.3.22 6장: 배포 빌드에서 개발용 화면 막기 — `/_sitemap`, 뼈대로 남은 `/explore?mode=cards`·`/user/[id]` (주소는 그대로). 앱 전체 에러 화면 |
| 2027-01-02 | v0.3.21 기획 회의 결정: 저장 버튼 6단계부터, 저장 완료에 공개 범위 → `/experience/[id]/publish?start=preview`, 회차 공개 흐름(DB·서버 대기), 탑 "경험 더보기" → `/archive?view=list` (주소는 그대로) |
| 2026-12-29 | v0.3.20 Q&A (하영 결정): `/card/[id]/ask` 전체 화면 + `?edit=`, 답하기는 `/card/[id]?answerTo=` 화면 안 상태(옛 answer 주소는 replace), `/report?targetType=qa_question\|qa_answer&targetId=`, `/report/[id]` 글 삭제 안내 + 5장 `content_deleted` 목적지, F7 |
| 2026-12-29 | v0.3.19 5장 알림 목적지: `helpful` → `/card/{experience_id}?qa=`, `activity_new` → `/activity/{activity_id}` (하영 OK) |
| 2026-12-29 | v0.3.18 주소 변경 없음. 보관소 '담은 활동' 은 `?section=questions` 안 묶음(새 section 값 안 만듦), 홈 '더 적어보기' → `/question/[id]/answer` (N8) |
| 2026-12-29 | v0.3.17 주소 변경 없음. 저장 완료 → (진행 중) 리마인드 요일·시간 `/settings/reminder/[experienceId]` 나가는 길, 푸시 권한은 리마인드 '받기' 때 처음 한 번 (N2) |
| 2026-12-28 | v0.3.16 ACT-01 `/activity/[id]` 추가 (하영 OK): 4장 표·3장 트리·F8 흐름. id 만 주소에, 더보기는 화면 안 |
| 2026-12-28 | v0.3.15 HOME-01 분석 카드는 DB(`analysis_run`·`analysis_pattern`)만 읽음(Claude 안 부름), 8장 보관소 '내 분석' 임시 `/analysis` 링크 (결정 대기 유지) |
| 2026-12-27 | v0.3.14 4.3: 저장 완료 = 요약 + 홈으로·경험 보기·더 수정하기·(정리 확인), 뒤로가기 = 홈으로 (하영 요청) |
| 2026-12-27 | v0.3.13 4.6: `/card/[id]?fromQuestion=<questionId>` 추가 (하영 OK) — 주소 없이 넘기던 배너를 param 으로 |
| 2026-12-27 | v0.3.12 4.5: /question/[id] = EXP-01d, 탐색 시트는 주소 없음. 카드 상세 배너는 v0.3.13 에서 `?fromQuestion=` 으로 |
| 2026-12-27 | v0.3.11 4.3: 공식 활동은 분야 추천만(자동 선택 안 함), 5·6단계 저장 버튼 메모 (지은님 프로토타입 REC-01~07) |
| 2026-12-27 | v0.3.10 0.6: 지금 쓰는 서버 = 재현 맥 + ngrok(`/team` 경로), 꺼지면 NETWORK 정상, 저장·regenerate 는 Claude 비용, 웹은 CORS 허용 필요 |
| 2026-12-27 | v0.3.9 6장: 세션 확인 중(loading)엔 가드를 정하지 않고 로딩 글자만, 로그아웃 때 들어온 링크는 기억했다가 로그인 뒤 이동 (5장 장치를 일반 링크까지) |
| 2026-12-27 | v0.3.8 #40 머지 반영: 머리말·5장 기준을 main 으로, 4.4 회차 기록 — 끝난 경험은 추가·수정만 막힘(보기·지우기 됨, 소윤 확인), 8장 배포 위치 이슈 #43·Vault 비어 있음 |
| 2026-12-26 | v0.3.7 0.5·0.6: `EXPO_PUBLIC_DEV_SESSION=real` 일 때만 진짜 Supabase 로그인, 테스트 계정 변수 이름 `EXPO_PUBLIC_DEV_LOGIN_EMAIL`·`_PASSWORD` |
| 2026-12-26 | v0.3.6 5장: 안드로이드 `default`(기타) 채널 — 서버가 모르는 type 에 싣는 channelId (PR #40) |
| 2026-12-26 | v0.3.6 개발용 `/dev/lab3d` (3D 실험실) 추가 — P5 전에 블록 디자인을 따로 실험 |
| 2026-12-20 | v0.3.5 R-10 앱 식별자(안드로이드 패키지 이름) 추가, 임시 `com.drunkengenz.app` |
| 2026-12-20 | v0.3.4 머리말: ROADMAP 레포에 있음, CLAUDE_DESIGN 은 P3 전에 |
| 2026-12-20 | v0.3.3 6장 가드: 로그아웃이면 `/welcome`부터, 프로필 없으면 `/dev/*`도 숨김 (P1-T5 에서 발견) |
| 2026-12-20 | v0.3.2 가짜 세션 값 셋 (`0` / `1` / `no-profile`), 값 바꾸면 `expo start -c` |
| 2026-12-20 | v0.3.1 레포에 커밋 (`mobile/docs/`). R-1·R-2·R-7 확정 (12/19), R-9 행을 R-8 아래로 |
| 2026-12-19 | v0.1 작성 (PRD ver.1·API v0.3.6·CLAUDE.md 기준). 화면 ID는 기능명세서 대조 전 |
| 2026-12-19 | v0.3 클코 검토 11건: 0.5 제목 "뼈대 1차 범위", 가짜 세션 = 세션+프로필, 테스트 계정은 확인용 "하영" 계정 재사용, 0.6 환경 절 신설(서버 후보·로컬 서버 조건·sweep 겹침), 수정 모드 draft 분리, 꺼진 앱 알림 처리, `experience_log` 거부 → FORBIDDEN, R-6 확정(개발 빌드), R-9 스킴 임시 `drunkengenz`, E6·E7 → 5장, 8장에 배포·vLLM. P6 언급을 ROADMAP v2 P2로 |
| 2026-12-19 | v0.2 레포 대조 반영 (클코 보고 17건): 기준 문서 버전 정정, 서버 미구현 7개 표시, 내 프로필 DB 직접, 운영기관 제거(PR #29), 연락처 지우기(PR #30), `/search` 추가(PR #31), 알림을 notification 브랜치 기준으로(방해 금지 삭제, reminder 서버만, related_found·helpful·saved 목적지), DB 에러 매핑, R-7·R-8 추가 |
