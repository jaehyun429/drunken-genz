# ROADMAP.md — 앱 프론트엔드 로드맵 & 작업 지침

> 큰 그림(Phase)에서 오늘 할 일(Task)까지 내려오는 지도.
> Claude Code는 작업을 시작할 때 "지금 어느 Phase의 어느 Task인지"를 이 문서에서 찾고, 끝나면 체크한다.
> 위치: `mobile/docs/ROADMAP.md` · v2.0.92 · 최종 갱신: 2027-01-02
> 함께 읽을 것: `ROUTING.md`(화면 주소·이동), `CLAUDE_DESIGN.md`(디자인 토큰·부품·미결 질문), 루트 `CLAUDE.md`, `docs/API_명세서.md`

---

## 0. 북극성

> **같은 데이터를 여러 화면이 보여주고, 바꾸기 쉬운 구조.**

모든 순서 결정은 이 질문 하나로 한다: **"나중에 이걸 바꾸려면 몇 군데를 고쳐야 하나?"**
답이 "한 군데"가 되도록 **바꾸기 어려운 것(라우터·데이터 경로) → 눈에 보이는 것(부품·화면·3D)** 순으로 쌓는다.

### v2.0에서 바뀐 전제 (12/19)
- 앱 코드는 **`mobile/`에 새로 시작**한다 (레포에 앱 코드 0개 확인). v1의 "기존 `App.tsx`·`Tower.tsx` 이전" 작업은 없어짐. 3D 프로토타입이 따로 있으면 P5에서 가져온다
- **디자인보다 구조 먼저.** 모든 화면을 `<ScreenStub>`으로 먼저 깔고, 디자인이 오면 stub 자리에 끼운다 (ROUTING 0.5장)
- 백엔드가 상당 부분 만들어져 있으므로 **화면 디자인 전에 실제 서버를 붙여본다** (P2). 서버 미구현 7개는 mock 유지 (ROUTING 4장 "(서버 미구현)")

---

## 1. 이 문서를 읽는 법

```
Phase      몇 주짜리 큰 목표.          "왜 이 순서인가"가 있다
  └ Milestone  눈으로 확인 가능한 결과.    "앱을 켜면 ~가 보인다"
      └ Task       한 세션 = 한 커밋 크기.    리뷰 15분 안에 끝나는 크기
          └ 완료 기준  체크리스트.              전부 ✅여야 Task 완료
```

### Task 크기 판단 기준 (하나라도 넘으면 쪼갠다)
- 한 문장으로 설명이 안 된다
- 변경이 대략 300줄을 넘는다 (생성 파일·stub 일괄 생성은 예외)
- 화면이 2개 이상 걸려 있다 (같은 화면의 상태 여러 개는 OK, P1 stub 일괄 생성은 예외)
- 하영이 15분 안에 리뷰할 수 없다

### 모든 Task 공통 완료 기준 (Definition of Done)
- [ ] `npm run check` 통과 (타입 검사 + 린트 + 테스트. P1-T1에서 만들고 P1-T7a에서 테스트 추가)
- [ ] 기기(또는 웹)에서 직접 눈으로 확인함
- [ ] P3 이후: 하드코딩된 색·간격 없음 (토큰만 사용)
- [ ] 라우트를 바꿨으면 `ROUTING.md` 먼저 고침
- [ ] 이 문서의 Task 체크박스 + 3장 "현재 위치" 갱신
- [ ] 커밋 메시지: 루트 `CLAUDE.md` 규칙 따름 — `feat(P1-T2): 탭 라우터 구성`. 명세 화면이면 `feat(REC-04): …`

---

## 2. 전체 지도

| Phase | 이름 | 끝나면 보이는 것 | 왜 이 순서 |
|---|---|---|---|
| **P0** | 문서 | 레포에 ROUTING·ROADMAP·CLAUDE_DESIGN이 있다 | 클코가 읽을 기준이 레포 안에 있어야 함 |
| **P1** | 뼈대 | **모든 화면이 간판(stub)으로 있고, 눌러서 다 돌아다닌다.** 딥링크도 된다 | 화면을 만든 뒤 라우터를 넣으면 전부 옮겨야 함 |
| **P2** | 데이터 층 + 실제 연결 | **stub 화면에 진짜 서버 데이터가 뜬다** (미구현 API는 mock) | 화면이 "어디서 가져오는지" 모르게 만들어야 갈아끼우기 쉬움. 서버와 어긋나는 곳을 디자인 전에 찾음 |
| **P3** | 토큰·부품 | 버튼·칩·카드가 갤러리에 다 있다 | 화면은 부품 조립. 부품 없이 화면부터 만들면 같은 버튼이 세 벌 |
| **P4** | 화면 | stub이 하나씩 진짜 화면으로 바뀐다 | 디자인 "뒤집어씌우기". 데이터는 이미 붙어 있음 |
| **P5** | 3D | 홈·보관소에 블록이 들어간다 | 화면 틀 안에 끼우는 것. 성능 작업이 따로 큼 |
| **P6** | 품질 | 실기기에서 빠르고, 예외 상황에 안 깨진다 | 마지막에 측정해서 고침 |

> P3·P4는 디자인이 오는 순서대로 화면 단위로 겹쳐 진행해도 된다.

---

## P0. 문서

- [x] **T1** `mobile/docs/`에 `ROUTING.md`·`ROADMAP.md`·`CLAUDE_DESIGN.md` 커밋 — ROUTING·ROADMAP 커밋 완료 (12/20), CLAUDE_DESIGN 초안 12/31
- [x] **T2** 루트 `CLAUDE.md`에 "앱 작업 전에 `mobile/docs/ROUTING.md`·`ROADMAP.md`를 읽는다. 라우트를 바꾸면 `ROUTING.md` 먼저" 추가
- [x] **T3** ROUTING 7장 R-1·R-2·R-7 "확정 12/19" 표시
  - 완료 기준: 새 클코 세션에서 "작업 전에 뭘 읽어야 해?"에 세 문서를 답한다

**사람이 할 일 (코드와 병행):**
**P2 시작 전 점검 목록** (12/22 갱신). **P2-T1~T4 는 ⑥ Supabase 초대 + ② 테스트 계정만 있으면 됨** (Supabase 직접 경로). 서버 주소는 T5 부터:
- [ ] ① 재현: 서버 주소 (T5 부터 필요) — 12/19 GPU 서버 사용 금지로 확인용 서버(GPU+ngrok)가 살아 있는지 모름. 공유 주소가 없으면 하영 맥에서 로컬 서버 (LLM 이 Claude API 라 맥에서 돎, ROUTING 0.6)
- [ ] ② 재현: 테스트 계정 (T3 부터 필요) — 확인용 "하영" 계정에 비밀번호 걸기 (`.env.local`, 커밋 금지)
- [ ] ③ 재현: CORS — main(12/22)에도 없음. Expo 웹에서 서버 부를 때만 필요, 폰·에뮬레이터는 상관없음 → 웹 확인이 필요해질 때까지 미뤄도 됨
- [ ] ④ 재현·하영: ngrok 헤더 — ① 주소를 받으면 `ngrok-skip-browser-warning` 필요한지 확인 (클라이언트에 자리만 둠)
- [x] ⑤ 타입 위치 — PR #34 머지(12/21)로 **루트 `app-types/server-api.ts`** 로 확정 (12/22 하영). 앱은 `import type` 으로만 가져옴 (Metro 번들에 안 들어감)
  - [ ] 재현: 다시 뽑기 — `GET /v1/search`(#31)가 타입에 없음 (#31 머지 전에 뽑힘)
- [ ] ⑥ 소윤·재현: Supabase 초대 (T1 부터 필요) — 팀 프로젝트 URL·anon 키, `supabase gen types` 돌릴 접근 권한
- [ ] ⑦ 소윤: 응답 모델 — 공식 활동 검색·공개 5개·연락처 응답이 여전히 `unknown` (12/22). 그 전까진 앱 타입을 명세 예시로 손으로 쓰고 `TODO(소윤)`
- [ ] 재현 (12/22 추가): 임베딩(BGE-M3)이 GPU 서버 금지 후 어디서 도는지 (공개·관련 경험이 걸림) · 팀 DB 테스트 데이터(공개 카드 20장, 하영 계정 기록·질문)

**그 밖에:**
- [ ] 재현: ③ Vault 웹훅 주소 ④ 로컬 서버와 확인용 서버 동시 sweep 괜찮은지 (ROUTING 0.6)
- [ ] 재현: `jaehyun/notification` 머지 시점, 안드로이드 알림 채널 6개 이름·중요도, 배포 위치(이슈 #19)
  - 12/22: 앱에 채널 6개가 생김 (`src/navigation/androidChannels.ts`, id `qa`·`recommend`·`reach`·`reminder`·`draft`·`verification`) → 서버 `PUSH_ANDROID_CHANNELS` 켜도 됨. 이름·중요도는 임시값(TODO(재현)) — 정해지면 알려주기. 안드로이드는 채널을 만든 뒤 앱이 중요도를 못 바꿈
- [ ] 소윤: 서버 미구현 7개 일정
- [ ] 지은: ROUTING 8장 질문 (D-10 미뤄둔 경험, 분석 진입점, reach 화면, 로그인 방식)
- [x] ~~팀: Expo Go vs 개발 빌드~~ → 개발 빌드 확정 (CLAUDE.md 3장, 11/09). 뼈대 1차는 Expo Go로도 확인 가능

---

## P1. 뼈대 — "간판만 있는 앱"

**목표:** ROUTING.md 3장 트리 그대로 모든 라우트가 존재하고, 각 화면은 `<ScreenStub>`. 체험판(라우팅 뼈대 체험판 artifact)과 같은 동작을 진짜 앱에서.

### M1-1. 프로젝트
- [x] **T1** `mobile/`에 Expo(TypeScript) 생성, Expo Router, `app.json` scheme `drunkengenz`(ROUTING R-9 임시), `tsconfig` 경로 별칭(`@/`), `npm run check`, `.gitignore`(node_modules·.expo·ios·android), `.env.example`(ROUTING 0.6 변수)
  - 완료 기준: 기기·웹에서 빈 화면이 뜸. `npm run check` 통과
  - 12/20 완료: Expo SDK 58 (스토어 Expo Go 58.x와 짝, 59는 베타), 라우트는 ROUTING대로 `mobile/app/` (SDK 58 템플릿 기본은 `src/app/`이지만 `app/`도 동작 확인). 웹 확인 완료, 폰 Expo Go 확인은 하영

### M1-2. 라우터
- [x] **T2** `app/_layout.tsx`: SafeArea·QueryClient·세션 Provider 자리. `Stack.Protected` 가드 3개 (`(auth)` / `onboarding` / `(app)`) + 개발용 가짜 세션 `EXPO_PUBLIC_DEV_SESSION=1`
  - 12/20 완료: 가짜 세션 값 `0` / `1` / `no-profile` (ROUTING 0.5), 세션은 `src/auth/session.tsx` 한 곳. 웹에서 세 값 각각 `/welcome`·`(app)`·`/onboarding/profile` 확인. `(app)/index.tsx` 는 T3 에서 지울 임시 파일
- [x] **T3** `(app)/(tabs)` 탭 4개 (홈 / 내 경험 / 탐색 / 프로필, 기본 탭바), `(app)/_layout`에 `initialRouteName='(tabs)'`
- [x] **T4** `<ScreenStub>` 컴포넌트: 화면 ID·이름·받은 params·데이터 출처(DB/API/로컬)·나가는 길 버튼. 화면 정의는 `src/navigation/screens.ts` **한 곳**(ROUTING 4장을 코드로 옮긴 표)에서 읽음
  - 12/20 완료: 화면 38개(ROUTING 4장 + 기록 시작 `/record`)를 `screens.ts` 표로. 기존 라우트 6개(탭 4·welcome·onboarding)를 stub 으로 교체. 나머지 32개 화면 파일은 T5
- [x] **T5** 나머지 라우트 파일 전부 생성 (ROUTING 3장 트리), 각 파일은 `<ScreenStub id="..."/>` 한 줄. 표시 방식(push/modal/full/sheet/overlay)은 레이아웃 `options`로
  - 완료 기준: ROUTING 2장 흐름 F1~F7을 끝까지 눌러 이동. 뒤로가기 목적지가 ROUTING과 같음
  - 12/20 완료: 라우트 파일 32개 추가(전체 38), 표시 방식은 `presentation.ts`가 `screens.ts`에서 읽음. 웹에서 F1~F7 클릭 확인. 모달·시트 모양은 폰 확인 필요. 기록 모달 전체 닫기는 T6
- [x] **T6** 기록 플로우 draft 스토어 (Zustand + AsyncStorage persist, 7일), 수정 모드는 칸 분리·persist 안 함, 닫기 확인, 저장 후 `replace`로 기록 화면 제거
  - 12/20 완료: `src/features/record/` (draft·draftStore·RecordFlow·RecordStubs). 웹에서 저장 후 모달 전체 닫기(뒤로 = 홈, 기록 화면 DOM 0개, draft 지워짐)·재시작 후 이어쓰기·닫기 확인·7일 만료·수정 모드 칸 분리 확인. 폰 확인은 하영 체크리스트
- [x] **T7a** 딥링크 (Expo Go·웹에서 확인): 알림 → 주소 변환 `src/navigation/deeplink.ts` 한 곳 (ROUTING 5장 표, **단위 테스트**) · 알림 응답 리스너 + 앱 시작 때 마지막 알림 응답 확인 · 가드 리다이렉트(`write_more`, `/user/{me}`) · 로그인 전에 누른 알림의 목적지를 로그인 후 복원 · "쓰다 만 기록" 2일째 **로컬 알림** (저장하면 취소, CLAUDE.md 6장) · stub 의 "가짜 알림 보내기" 버튼 (로컬 알림으로 리스너 경로 확인)
  - 완료 기준: 가짜 알림을 눌러 5장 표대로 이동 (Expo Go), `exp://…/--/card/card-1?qa=qa-1`·웹 주소로 이동, 리다이렉트 2개 동작, 변환 단위 테스트 통과
  - Expo Go 제약 (SDK 58 문서 확인 12/20): 커스텀 스킴 안 열림(`exp://` 만), 안드로이드 원격 푸시 없음. 로컬 알림·응답 리스너·마지막 응답은 됨
  - 12/20 완료: `deeplink.ts`·`redirects.ts`(판단 함수 하나씩, P2 에서 진짜 데이터로)·`pendingDestination.ts`·`notificationRouting.ts`·`draftReminder.ts`, 알림함 stub 의 가짜 알림. `npm run check` = 타입 + 린트 + 테스트(20개). 웹에서 리다이렉트 2개·가짜 알림 7종 이동 확인. 폰(Expo Go)에서 가짜 알림 눌러 이동은 하영 확인
- [x] **T7b** 개발 빌드 확인 (**안드로이드 에뮬레이터 먼저**, iOS 는 Xcode 설치 후): `drunkengenz://` 스킴 (`npx uri-scheme open drunkengenz://card/card-1`) · 꺼진 앱에서 알림 눌러 열기 · 안드로이드 알림 채널 6개 (12/26 `default`(기타) 추가 → 7개, 모르는 type 용. 에뮬레이터 확인은 아직)
  - 준비: Android Studio + SDK, JDK 17, `ANDROID_HOME` (지금 맥엔 없음, Java 23 만 있음). iOS 는 Xcode (지금 없음)
  - 완료 기준: ROUTING 9장 체크리스트 중 딥링크 항목 통과 (개발 빌드)
  - 12/22 완료 (에뮬레이터 Medium_Phone_API_37.0): `drunkengenz://card/card-1`·`?qa=qa-1`·`experience/exp-1/log/new`(시트) 열림 + 뒤로 = 홈 · 10초 뒤 가짜 알림 예약 → 앱 프로세스 종료 → 알림 탭 → 차가운 시작에서 `/card/card-1?qa=qa-1`, 뒤로 = 홈 · 설정 > 알림에 채널 6개 (qa·reminder 중요도 HIGH, 나머지 DEFAULT) · 알림 권한은 앱 시작 때 안 묻고 버튼 누를 때 · 웹 회귀(t7a·t6·f4·flows) 통과
  - 빌드: `npm run android:build` (`scripts/with-jdk17.sh` 가 이 프로젝트에서만 JDK 17). 패키지 이름 `com.drunkengenz.app` 은 임시 (ROUTING R-10)
  - 실행: Metro `npx expo start --dev-client --port 8081` → `adb reverse tcp:8081 tcp:8081`
  - 에뮬레이터는 `-gpu host` 로 켠다 (`emulator -avd Medium_Phone_API_37.0 -gpu host`). auto 로 두면 이 맥에선 CPU 렌더러(lavapipe)가 골라져 시스템 UI 가 ANR
  - API 37 에서 개발 빌드가 처음 켤 때 "주변 기기"(`ACCESS_LOCAL_NETWORK`) 권한을 물음 — 개발 빌드 런처가 Metro 를 찾는 용도. 거부하면 다시 물어서 허용함. 배포 빌드 권한에 남는지는 P7 전에 확인
  - 경고: `unstable_settings.initialRouteName` 이 deprecated → `anchor` 로 바꾸라고 나옴. 동작은 같음. ROUTING 6장이 이 이름을 쓰므로 바꿀 땐 ROUTING 먼저

**하지 말 것:** 색·아이콘·레이아웃 디자인. 서버 호출.

---

## P2. 데이터 층 + 실제 연결

**목표:** 화면은 훅만 부른다. 훅 뒤에서 실제 서버 또는 mock이 돈다. stub 화면에 **응답 원본(JSON)을 그대로** 띄워 확인한다.

```
Supabase / FastAPI   ← 진짜 원본
      ↑
src/api/*            ← 저장소: 서버와 대화하는 유일한 곳. 영역별로 real / mock 구현
      ↑                 DB 에러·서버 에러를 같은 AppError { code }로 바꿔 올림 (ROUTING 6장)
src/features/*/hooks ← TanStack Query 훅: 앱 안의 단 하나의 사본(캐시)
      ↑
app/** 화면들         ← 훅만 부른다. 라우터로는 id만 받는다
```

### M2-1. 기반
- [x] **T1** 타입: 서버 타입은 루트 `app-types/server-api.ts` (PR #34, 12/21 머지, 재현이 `gen_app_types.sh` 로 갱신)를 `import type` 으로만 씀 · Supabase 타입은 `supabase gen types typescript` → `src/types/supabase.ts` (초대 오면) · 앱 모델 `models.ts` + mapper. 서버 쪽 절반(app-types 응답 모양 → 모델)은 초대 없이 먼저 가능
  - 12/22 서버 쪽 절반 완료. **실제 경로** (RULES.md 를 레포에 넣을 때 이 경로에 맞춘다):
    - 앱 모델: `src/models/` — `common.ts`(Page·Period·`pickEnum`, 모르는 enum → `'unknown'`) · `card.ts` · `question.ts` · `publish.ts`(공개·연락처·공식 활동) · `search.ts` · `index.ts`(다시 내보내기). 이름은 camelCase, 날짜는 ISO 문자열
    - 변환: `src/api/mappers.ts` (서버 snake_case → 모델, 순수 함수)
  - 12/27 서버 연결: 주소 변수 `EXPO_PUBLIC_API_URL`(`/v1` 앞까지, `/team` 같은 경로가 붙어도 됨 — `//` 안 생기는 것 테스트) · **모든 서버 요청에 `ngrok-skip-browser-warning: true`** (`src/api/client.ts`) · 개발용 "서버 확인 (GET 만)" 버튼 = `/v1/health` + `/v1/activities/search` (`src/api/serverCheck.ts`, SessionPanel, Claude 안 부름). Node 에서 JWT 로 200 확인, **웹은 CORS 로 막힘** (서버 `CORS_ORIGINS` 비어 있음 → 재현 요청) · Supabase 타입 재생성(`qa`·`qa_curious` 생김) · manual-types 는 그대로: 소윤 응답 모델은 #41 로 서버에 있지만 main 의 `app-types/server-api.ts` 가 12/22 뒤로 다시 안 뽑힘
    - 손으로 쓴 서버 타입: `src/api/manual-types.ts` (소윤 응답 `unknown` 인 것 + 서버 미구현 7개. `/search` 는 12/26 #39 로 app-types `SearchOut` 등으로 교체). 맨 위에 "app-types 재생성되면 지울 타입" 목록
    - 서버 응답 예시: `src/api/__fixtures__/server.ts` (`satisfies` 로 타입 검사, T11 mock 이 다시 씀)
    - 테스트: `src/api/mappers.test.ts`
  - 12/26 Supabase 절반 완료. **실제 경로**:
    - DB 타입(자동 생성, 손으로 안 고침): `src/types/supabase.ts` · 다시 뽑기 `npm run gen:types:supabase` = `scripts/gen-supabase-types.sh` (`npx supabase@3.8.0 gen types`, 프로젝트는 `.env.local` URL 에서. 먼저 각자 터미널에서 `npx supabase login`). **CLI 는 gen types 만** (루트 CLAUDE.md)
    - 앱 모델: `src/models/experience.ts`(`MyExperience`, status `in_progress·done`) · `src/models/profile.ts`(`MyProfile`). 서버 전용·MVP 제외 칸(embedding·masked·published_snapshot·photos·official_org_id·show_org·accept_coffeechat)은 안 가져옴
    - 변환: `src/api/dbMappers.ts` (`toMyExperience`·`toMyProfile`, jsonb 모양이 다르면 `{}` + 경고) · 예시 `src/api/__fixtures__/db.ts` · 테스트 `src/api/dbMappers.test.ts`
    - 나머지 테이블(`question`·`experience_log`·`notification`·`notification_setting`·`push_device`) 모델은 그 테이블을 쓰는 Task(T5~T10b) 에서. 분석의 `SavedQuestion` 은 그때 DB `question` 모델과 합침
    - 12/26 팀 DB 에 `qa`·`helpful_reason`·`report` 테이블 없음 (소윤 미구현 7개와 같은 상태, mock 유지)
- [x] **T2** Supabase 클라이언트(anon 키) + FastAPI 클라이언트(JWT 첨부, `{error:{code}}` 파싱) + `AppError` + `src/constants/errors.ts`
  - 12/22 서버 쪽 완료 (Supabase 클라이언트는 초대 오면 T3 과 같이): `src/constants/errors.ts`(명세 14개 + 앱 전용 `NETWORK`·`UNKNOWN`·`DUPLICATE`, 문구 TODO(기획)) · `src/api/AppError.ts`(서버 형식·FastAPI 422→`VALIDATION_FAILED`(옛 서버용)·서버 400 `details.fields[0]` → `details.field`(접두어 뗌, #39)·형식 없는 응답·DB `P0001`/`42501`/`23514`/`23505`) · `src/api/client.ts`(openapi-fetch, `@server-api` = 루트 `app-types/`, 주소 `EXPO_PUBLIC_API_URL`, JWT·401 은 `setAuthHooks` 자리, ngrok 주소면 건너뛰기 헤더, JSON 아닌 2xx → `NETWORK`). 테스트 16개
  - 12/26 Supabase 클라이언트 완료. **실제 경로**: `src/api/supabase.ts` — `getDb()`(처음 부를 때 하나 만듦, `EXPO_PUBLIC_DEV_SESSION=real` + URL·anon 키가 있어야, 아니면 `AppError NETWORK` 이유 글자) · 세션 AsyncStorage + 자동 갱신(앱이 앞에 있을 때만, `AppState`) · `unwrapDb`/`unwrapDbMaybe`(PostgREST 에러 → `fromDbError`) · `DEV_SESSION` 해석 `src/auth/sessionMode.ts`(모르는 값 → `1` + 경고). `@supabase/supabase-js` 2.121 (JS 만, 다시 빌드 필요 없음). **URL 폴리필 안 넣음** — Expo 가 WHATWG `URL` 을 전역으로 깔아 둠(`expo/src/winter`, Expo 문서 "Using Supabase"). 테스트 `src/api/supabase.test.ts`. 서버 클라이언트 토큰 연결(`setAuthHooks`)은 T3
- [x] **T2b** (12/22 추가) TanStack Query 기반 — 서버 없이 mock 위에서. **실제 경로**: 기본값 `src/api/queryClient.ts`(`NETWORK` 만 2번 다시 시도, 쓰기는 다시 시도 안 함, staleTime 30초, 401 로그아웃은 client.ts 한 곳) · 쿼리 키 + 쓰기 뒤 무효화 규칙 `src/api/queryKeys.ts` · 영역별 훅 `src/features/{cards,question,analysis,publish,record,qa,profile}/hooks.ts` · 테스트 `src/api/hooks.test.tsx`(`@testing-library/react-native`)
- [x] **T2c** (12/22 추가) stub 에 훅 응답 글자로 (서버 경로 화면부터, mock): 탐색 카드 목록(`?genre=`, 다음 쪽)·카드 상세·질문의 관련 경험(`?filter=`)·분석·공개 미리보기+상태(`?visibility=profile` 에러). 로딩·에러(code·HTTP·문구·다시 시도)·빈 결과·끝을 글자로. **실제 경로**: `src/navigation/QueryDump.tsx`(`QueryDump`·`PageDump`) · `src/features/cards/screens/CardStubs.tsx` · `src/features/analysis/screens/AnalysisStub.tsx` · `src/features/publish/screens/PublishStub.tsx` · `src/features/question/screens/QuestionStub.tsx`(관련 경험 추가). 확인용 주소: `/card/nope`(NOT_FOUND) · `/question/q-empty`(0개) · `/experience/exp-1/publish?visibility=profile`
- [x] **T3** 개발용 로그인: `__DEV__`에서 확인용 "하영" 계정 `signInWithPassword` (`.env.local`, 커밋 금지). 가드를 실제 세션으로 전환. 서버 주소는 ROUTING 0.6 후보 중 하나
  - 완료 기준: 앱 실행 → 자동 로그인 → 홈. 로그아웃 → `(auth)` stub
  - 12/26 완료 (`EXPO_PUBLIC_DEV_SESSION=real` 일 때만). **실제 경로**: 세션 `src/auth/session.tsx`(real: Supabase 세션 + 내 `profile` 행 유무로 가드, 앱을 켤 때 저장된 세션이 없으면 한 번 자동 로그인 — 로그아웃 뒤엔 다시 안 함, 서버 클라이언트 `setAuthHooks` 연결 / 가짜: 지금처럼 + 메모리 로그아웃) · 테스트 계정 `src/auth/devLogin.ts`(`__DEV__` 에서만) · 상태 글자·버튼 `src/auth/SessionPanel.tsx`(welcome·login·onboarding/profile·settings stub, 로그아웃 / 개발 계정으로 로그인) · lint `eslint.config.js`(다른 파일에서 `EXPO_PUBLIC_DEV_LOGIN_*` 금지) · **`npm run check:secrets`** = `scripts/check-secrets.mjs`(배포용 웹·안드로이드 번들에 값·변수 이름이 없는지, `--control` 은 개발용 번들에서 찾아지는지)
  - 확인(웹): 자동 로그인 · 새로고침해도 세션 유지 · 로그아웃 → `/welcome` · 다시 로그인 · check:secrets 통과(웹 70개·안드로이드 28개 파일)
  - **하영 계정(12/26 읽기만): `profile` 행 없음, `experience` 0개** → 자동 로그인 뒤 홈이 아니라 `/onboarding/profile` 로 감 (가드대로). `(app)` 화면(T4 보관소 포함)은 profile 행이 생겨야 열림 → 재현에게 profile·경험 데이터 요청
- [x] **T3b** (12/26 추가) 온보딩 프로필 만들기 (PRF-⑨) — 재현에게 부탁하는 대신 앱이 원래 하는 길로. 명세 1.7·`docs/앱_붙이는_순서.md` 1번: 앱이 `profile` 직접 insert (서버 API 없음, `user_id` 는 DB 기본값). **실제 경로**: 닉네임 검사 `src/features/profile/nickname.ts`(앞뒤 공백 뺀 2~10자 = `NICKNAME_MIN/MAX`, 12/22 POL-35 로 12→10. 연락처 모양·중복은 DB 가 막음) · 훅 `useCreateProfile` (`src/features/profile/hooks.ts`) · 세션 `createProfile`(real: `src/api/real/profile.ts` `createMyProfile` — **23505 를 제약 이름으로 나눔: `profile_nickname_unique` → `NICKNAME_TAKEN` 실패, 그 밖(내 행 이미 있음) → 다시 읽어 성공** → profile=true 면 가드가 홈으로 / 가짜: 메모리) · stub `src/features/profile/screens/OnboardingProfileStub.tsx` · `fromDbError` 가 제약 이름을 `details.constraint` 로, 아는 제약은 `details.field`·`reason` 까지 (`DB_CONSTRAINTS`: 글자 수 `profile_nickname_length`·옛 `profile_nickname_check` / 연락처 `profile_nickname_no_contact`, 문구 `VALIDATION_MESSAGES`). 명세 차이 B-02. 웹(가짜 `no-profile`) 확인: 짧은 닉네임 → `VALIDATION_FAILED`, 저장 → `/`. **real 저장은 하영이 직접** (팀 DB 에 진짜 행)
  - 12/27 real 저장 확인 (하영 계정 profile 행 생김, 읽기만으로 확인). experience 는 0개

### M2-2. 관통 한 줄 (walking skeleton) ⭐
- [x] **T4** 보관소: `experience` 목록을 실제 Supabase에서 → `/archive` stub에 JSON으로. 경험 하나 눌러 `/experience/[id]`에서 단건 조회
  - 12/27 완료 (읽기만). **실제 경로**: 인터페이스 `ArchiveRepo` (`src/api/repositories.ts`) · real `src/api/real/archive.ts`(select 만, **`.eq('user_id', 나)` 를 목록·상세 둘 다에** — RLS 는 지금 `experience_own` 하나라 남의 행을 안 주지만 그것에만 기대지 않음) · mock `src/api/mock/archive.ts`(상태 흉내 `setMockArchiveScenario`: 정상·빈 목록·NETWORK) · cursor `src/api/archiveCursor.ts`(`created_at|id`, **created_at 은 DB 글자 그대로** — Date 로 바꾸면 마이크로초가 잘림, PostgREST `or` 값은 큰따옴표) · 고르는 곳 `src/api/index.ts`(`DEV_SESSION=real` 이면 real) · 키 `queryKeys.archive`(userId 포함) · 훅 `src/features/archive/hooks.ts` · stub `src/features/archive/screens/ArchiveStubs.tsx` · 예시 `__fixtures__/db.ts` `archiveRows`(23개 + 남의 행, 쪽 경계에 같은 시각·밀리초까지 같은 쌍) · 테스트 `src/api/archive.test.ts` · jest 전역 `jest.setup.js`(AsyncStorage 가짜)
  - 확인(웹 가짜): 불러오는 중 → 20 → 23개 끝, 남의 행 없음, 경계 두 행 다 있음, 빈 목록, NETWORK+다시 시도, 상세 내 것·없는 id·남의 id(NOT_FOUND, 주소 그대로). 웹 real: **"1쪽 · 0개 — 빈 결과"** (팀 DB 에 쓰지 않음)
  - **발견한 문제 (real 만)**: 앱을 새로 켜며 주소로 바로 들어가면(`/archive`, `drunkengenz://experience/…`) 홈으로 감. 저장된 세션을 읽는 1초쯤 동안 가드가 "로그아웃"이라 `(auth)` 로 갔다가, 로그인 뒤 `(app)` 의 첫 화면으로 가기 때문. 알림 탭은 목적지를 기억해서 괜찮음. → **12/27 고침**: 세션 상태 3가지(`loading`/`signedOut`/`signedIn`, `src/auth/session.tsx` `sessionStatus`), loading 동안 루트 레이아웃은 가드를 정하지 않고 로딩 글자만(`app/_layout.tsx`), 로그아웃 때 들어온 링크는 `pendingDestination` 으로 기억 → 로그인 뒤 이동(`src/navigation/linkDestination.ts`, 테스트 `linkDestination.test.ts`). ROUTING v0.3.9 6장. 웹 확인: real 새 브라우저로 `/archive`·없는 경험 주소 그대로 / 가짜 `0` 로 `/archive` → welcome → 로그인 뒤 `/archive`
  - 완료 기준: 실제 데이터가 보임. 명세와 다른 점을 `mobile/docs/명세_차이.md` 에 B-xx로 기록 (T4 에서 새로 나온 것 없음 — B-01 은 미리 적어 둠)

### M2-3. 영역별 연결 (영역 1개 = Task 1개, 서버 구현된 것부터)
- [x] **T5a** (12/27, T5 를 나눔) 기록 저장·수정 — Supabase 직접, 서버 없이. 공식 활동 검색(`/activities/search`)은 서버가 붙으면 (그때까지 `official_activity_id` 늘 null)
  - **실제 경로**: 칸 `src/features/record/fields.ts`(`RecordFields` = `src/models/experience.ts` `ExperienceInput`, `validateForSave`·`readFields`·`fieldsFromExperience`) · 단계별 입력 `src/features/record/screens/StepFields.tsx`(디자인 없음, 칩은 쉼표 자유 입력 TODO(기획)) · 저장 흐름 `RecordStubs.tsx`(저장 버튼 → 검사 → insert/update → draft 지움 → `/record/saved?id=`) · 훅 `useCreateExperience`·`useUpdateExperience` (**다시 시도 0번**) · DB 로 바꾸기 `src/api/dbMappers.ts` `toExperienceWrite`(앱이 쓸 수 있는 칸만) · 저장소 `ArchiveRepo.createMine`·`updateMine`(real: insert→select→single / update `.eq(id).eq(user_id).eq(updated_at 글자 그대로)` 0행이면 `VERSION_CONFLICT`) · 상수 `limits.ts`(숫자마다 db 제약 출처 주석)·`choices.ts`(분야 9·유형 7, DB check 와 같은 글자) · 테스트 `fields.test.ts`·`src/api/experienceWrite.test.tsx`(DB 파일의 grant 줄을 읽어 칸 비교)
  - `updated_at` 트리거 확인: `db/000_soyun_record.sql` `experience_touch_updated_at_trg` (BEFORE UPDATE, 사용자가 쓴 칸이 바뀔 때만 now()) → 버전 확인이 실제로 걸림
  - 두 번 저장 위험: DB 가 앱 id 를 안 받음 → 명세_차이 **B-03** (소윤)
  - 12/27 real 저장 확인(하영): 경험 1개 생김. **저장 1초 안에 question_batch 1개(done, claude-sonnet-5-5, prompt v7)·질문 4개가 생김** → Vault 가 이제 채워져 있고 팀 DB 를 보는 서버가 켜져 있음 (GitHub 에는 기록 없음, 재현 확인)
  - 확인(웹 가짜): 빈 칩 저장 막힘 → 저장 → 저장 완료(새 id) → 상세 값 맞음 → 수정 모드 칸 채워짐 → 수정 → 충돌(mock 버튼) → 다시 불러와 저장. real 저장은 하영이 직접
- [x] **T5a-2** (12/27) 칩을 지은님 기획 목록으로 — 자유 입력 → 고르기. **실제 경로**: `src/constants/choices.ts` 한 곳(공통 한 일 6 + 분야별 한 일·상황, 감정 9 + 직접 입력, 기타 분야의 상황은 직접 입력만) · 분야 바꾸면 그 분야에 없는 칩·보강 빠짐(`fields.ts` `withGenre`) · 목록 밖 칩은 저장 막음 + "(목록 밖 — 눌러서 빼기)" 버튼으로 뺄 수 있음 · 개수는 DB 기준(한 일 1~3, 상황 ≤2, 감정 ≤2). 테스트 `choices.test.ts`(분야·유형 = DB check 글자, 칩 이름 규칙, **서버 `QUESTION_DECISION_CHIPS` 가 상황 목록에 다 있는지**). 조건 축은 `experience.conditions jsonb`(키 자유) 칸이 있어 화면 그대로, 값은 TODO(기획). 양가감정·감정 외 직접 입력 TODO(기획)
- [x] **T5a-3** (12/27) 기록 화면을 지은님 프로토타입 REC-01~07 모양으로 (와이어프레임, 회색조 — 색·글꼴은 P3). **실제 경로**:
  - 부품 `src/features/record/screens/wire.tsx`(칩·입력칸·태그 줄·아래 버튼·토스트, 기록 화면 전용) · 화면 `RecordStubs.tsx` `RecordStepStub`(✕/← · n / 7 · 태그 줄 · 단계별 아래 버튼) · 칸 `StepFields.tsx`
  - 규칙 `fields.ts`: `stepReady`(1단계 활동명, 2단계 분야, 3단계 역할·기간이 있어야 다음) · 끝난 활동은 끝 달 필수·진행 중은 끝 달 "진행 중" 잠김 · "끝나는 달이 시작보다 빨라요" · 달은 2026.05 로 써도 2026-05 로 저장(`normalizeMonth`) · 기간 태그 `periodLabel` · 문장 틀 `oneLinerFromTemplate`("~했지만 ~했어" + 감정 2개 → "힘들었지만 뿌듯했어") · 분야 바꿀 때 빠질 칩 확인 창 `chipsLostByGenre`
  - 1단계 공식 활동 검색: 0.3초 기다림, 스켈레톤 3줄, "검색에 실패했어요" + 다시 시도·건너뛰기, 맞는 글자 굵게, 기록 5개 미만 숨김, 고르면 "공식 활동 연결됨" + 기수(1~99). real 은 `src/api/real/activities.ts`(웹은 CORS 전까지 실패 화면). **"+ 새 활동 등록"(REC-01c)은 안 만듦** (사용자 등록 없음, 루트 CLAUDE.md 6장)
  - 2단계 공식 활동 분야 추천(누르면 선택) · 유형 다시 누르면 해제 / 3단계 최근 쓴 역할 칩(내 경험 첫 쪽) / 4단계 공통·분야 칩 나눠 보임, 4개째 토스트, "+ 직접 입력" → `custom_chips`(명세_차이 B-06), 고른 칩마다 한 줄 보강 / 5단계 조건 값(규모·방식·내 역할·자율성, 축마다 여러 개 — `choices.ts CONDITION_VALUES`) / 6단계 상황·감정 "+ 직접 입력", 상황 보강 "그때 어떤 일이 있었나요?" / 7단계 문장 틀 3개, 0 / 100, AI 사용 안내, 공개 범위 안내
  - 저장 실패: "저장하지 못했어요. 쓴 내용은 폰에 남아 있어요" + 다시 시도 (NETWORK 는 B-03 안내, 충돌은 다시 불러오기)
  - 확인: 웹 가짜 모드에서 1→7 저장, 검색 실패, 진행 중, 분야 바꾸기 확인 창, 닫기 → 이어서 쓰기 → 저장 → 다음 새 기록 빈 칸, 수정 모드 옛 칩 빼기. 브라우저 에러 0
- [x] **T5b** (12/28, ARC-01·02 줄에서 함 — `useExperienceMenu` ⋯ 메뉴·확인 창) 기록 삭제 (`experience` delete, 회차 기록 같이 지워짐) — 확인 창, 보관소·상세 무효화
- [x] **T5c** (12/28 추가·읽기, REC-09·09a 줄 — 회차 수정·삭제·B-14 칩은 기획 답 뒤) 회차 기록 (`experience_log` insert·수정·삭제). id 는 화면이 열릴 때 앱이 UUID, `23505` = 성공. 끝난 경험은 추가·수정만 막힘 (ROUTING 4.4)
- [x] **T5 서버 쪽** (12/27~28 real, REC-04a-①·ACT-01 줄) 공식 활동 검색 `/activities/search` + 운영기관 없음(12/7) + 기수 — 서버 주소가 오면
- [x] **#44·#45·#46 머지 후** (12/28 기준선 줄에서 합침·타입 반영. Q&A 쓰기 연결은 하영이 QA 명세 준 뒤) (소윤 Q&A·도움이 된 이유·신고, 12/27 리뷰 중)**: 머지 전엔 손대지 않음
  - 타입 재생성(`npm run gen:types:supabase` + app-types)
  - #44 카드 상세 `qa[]` 새 모양 (type 빠짐, 익명 닉네임·궁금해요 수·수정됨·작성일 추가, 궁금해요 많은 순) + **`answer_hidden`** = true 면 "신고한 답변이에요"
  - #45 도움이 된 이유: 답변 👍 + 이유. 👍 는 답변마다 1번, 수는 모두에게, 이유는 카드 주인에게만
  - #46 신고·차단 `POST /v1/reports`, 글 삭제 안내 `GET /v1/reports/{id}`, 에러 **`WRITE_RESTRICTED`**(`details.until` 풀리는 날짜) → `errors.ts` 에 추가
  - **안드로이드 알림 채널 `moderation`**(신고·이용 제한) 추가 — 없으면 그 푸시가 안드로이드에서 안 뜸 (`androidChannels.ts`, ROUTING 5장)
  - 모양은 `docs/API_명세서.md` 2부 Q&A·1.12
- [x] **T6a** (12/27) 이 경험의 질문 — 목록 읽기 + 상태 + 다시 시도·질문 (다시) 만들기. **실제 경로**:
  - 읽기: Supabase 직접 `repos.myQuestions.forExperience` (`src/api/real/myQuestions.ts`: experience `created_at` + `question_batch` 최근 generation 1개 + `question` 전부, 셋 다 `eq user_id`) — Claude 안 부름
  - 서버: `src/api/real/questions.ts` regenerate·retry·answer (real 세션이면 서버로, 💰). 다시 시도 0번, 누르는 동안 막음
  - 상태: `src/features/question/state.ts` `questionState` — batch 없음 10분 안 = 준비 중 / 10분~72시간 = "아직 준비 중이에요" / 72시간 넘음(sweep 안 집음) = "질문 만들기" · pending = 준비 중 · failed connection = "다시 시도" · failed model = "이 기록으로는 질문을 만들지 못했어요"(버튼 없음, TODO(기획)) · done(+no_new "새로 만들 질문이 없어요") = "질문 다시 만들기" + 확인 창 "지금 질문 중 담지 않은 건 사라져요 · 24시간에 1번". 숫자는 `limits.ts`(72시간은 서버 `SWEEP_MAX_AGE_H` 출처, 10분 TODO(기획))
  - 다시 읽기: 준비 중이면 3초마다, **2분 상한**(넘으면 "아직 준비 중이에요"), 화면이 안 보이면 멈춤, 다시 보이거나 다시 만들기가 받아지면 2분 새로 (`hooks.ts` `useExperienceQuestions`, `polling.test.tsx`)
  - retry 404(batch 없음) → "질문 만들기" 버튼으로. regenerate 429 → `details` 로 "24시간에 1번"
  - 화면: `/experience/[id]/questions` stub (`ExperienceQuestionsStub.tsx`). 가짜 세션에선 mock 시나리오 버튼 10개 (`src/api/mock/questions.ts`, 서버 규칙 흉내: 새 생성 done 때 안 담은·답 안 한 질문 지움, retry 404·400)
  - 확인: mock 10개 시나리오 웹에서 전부 + real 읽기만(하영 기록 1개: done, 더 적어보기 2·해볼 것 1·상상해보기 1, 서버 POST 0번). regenerate·retry 는 real 에서 안 누름
- [x] **T7a** (12/27) 탐색을 지은님 프로토타입 EXP-01·01a·01b·01b-2·01c·01d·01e·02 모양으로 (와이어프레임). **실제 경로**:
  - 공용 부품 `src/ui/wire.tsx` (기록에서 옮김 + 시트·라디오·유형 태그·화면 머리)
  - `/explore` `src/features/explore/ExploreScreen.tsx`: 「활동명」에서 나온 질문 ⌄ → 내 경험 고르기 시트(검색·유형 필터·최근 순·✓) · 전체/해볼 것/상상해보기 · 질문 카드(해볼 것 = ☆ 담기·이미 해봤어요, 상상해보기 = ☆ 담기·메모하기) · 관련 경험 1개 미리보기 · 관련 경험 더보기 › · 기록 0개면 기록하러 가기. `?mode=cards` 는 예전 공개 카드 목록 뼈대 그대로
  - 시트 `src/features/explore/parts.tsx`: 담기 완료(담은 수 / 20, 5초 실행 취소, 관련 경험 보기 = 그 질문 위치로) · 이미 해봤어요 2단계(내 기록과 연결 → 추천 기록 3개·다른 기록 찾기·답(선택) → `linked_experience_id` + 답은 memo B-08 / 새 기록 남기기 → 빈 기록 1단계, 위에 질문, 저장하면 자동 연결) · 관련 경험 없음(담아두기 = 담기 + `notify_on_related`, 비슷한 질문 보기는 서버 API 없어 "준비 중")
  - `/question/[id]` `RelatedScreen.tsx` (EXP-01d) · `/card/[id]` `src/features/cards/screens/CardDetailScreen.tsx` (EXP-02: 내 질문 배너·인증·공식 활동 정보(B-09)·태그 요약 한 일/조건/상황/느낀 점·원문 펼치기 ①②③·반응 + "어떤 점이 달랐나요?"(B-07)·질문 N개·질문 남기기(내 카드·질문 받기 꺼짐이면 비활성)···· 신고·비공개로 바뀐 경험이에요)
  - 데이터: 질문 읽기·담기·메모·연결은 Supabase 직접 (`repos.myQuestions` getOne·update·savedCount, 담기 20개는 DB 트리거 QUESTION_SAVE_LIMIT). 관련 경험·카드·반응은 **아직 mock** (POST /related 는 서버가 LLM 재정렬 → 💰, real 은 하영 OK 뒤)
  - 확인: 웹 가짜 모드에서 담기→시트→관련 경험 보기, 이미 해봤어요→연결→해봤어요 ✓, 내 경험 바꾸기, 상세보기→카드(배너·반응), 관련 경험 더보기, 관련 경험 없음→담아두기, 새 기록 남기기→기록 위 질문. 에러 0
  - QA-01·02·03 (카드 Q&A 목록·질문 남기기·도움이 된 이유)은 **#44·#45 머지 뒤** (모양이 바뀜 — 위 메모)
- [x] **T7b** (12/27) 관련 경험·카드·반응·검색 real (`src/api/real/cards.ts`) + 💰 카운터(`src/api/costMeter.ts`, SessionPanel, __DEV__) + B-08 메모/답 나누기(`src/features/explore/memo.ts`). 에뮬레이터 real: 탐색 질문 2개 → POST /related 200 빈 목록 → EXP-01c (공개 카드 0장)
  - **서버 /related 규칙 (12/27 코드 확인)**: 내 카드·차단 관계는 빠짐(`match_public_cards` user_id <> me + 읽을 때 한 번 더) · 최소 장수 없음, 대신 유사도 0.55 미만은 버림 · 후보가 있을 때만 Claude 재정렬 1번(실패 시 2번까지, 그래도 실패면 유사도 순으로 주고 저장 안 함) · 결과는 질문·filter 별 `related_cache` 에 **기한 없이** 저장, 담긴 카드가 비공개·삭제되면 다시 계산 · ⚠️ **빈 결과도 저장됨** → 나중에 카드가 생겨도 그 질문은 빈 채로 (예외: `notify_on_related` 켠 질문은 새 카드 임베딩 때 다시 맞춰 봄) · 검색어 임베딩이 실패하면 503 AI_UNAVAILABLE. 12/27 지금 서버에서 임베딩 동작 확인(첫 호출 23초)
- [x] **T8** (12/27) 공개 흐름 real: `/experience/[id]/publish` 로직 `src/features/publish/usePublishFlow.ts` + view `screens/PublishScreen.tsx` (2.9 원칙). 상태 → 미리보기(카드 모습·가림 제안 가리기/그대로·연락처 경고·질문 받기) → 익명으로 공개. 409 STALE 이면 details(새 미리보기 통째)로 바꾸고 다시 확인. 공개 중이면 질문 받기 켜고 끄기·내리기(확인 창)·다시 공개(고친 뒤). 프로필 공개는 베타에서 막힘(학교 인증). Claude 안 부름. 공개 확정 → DB 웹훅(`experience_published_webhook`) → 서버가 임베딩(+1분 sweep)
  - 에뮬레이터 real: 상태·미리보기 확인. **확정은 하영이 직접**
- [x] **A** (12/27) 이메일 로그인·가입 (팀 베타, Supabase 이메일+비밀번호). 로직 `src/features/auth/useEmailAuth.ts` · view `screens/LoginScreen.tsx` · 규칙 `src/auth/emailAuth.ts`(입력 검사, Supabase 에러 → `AUTH_*` 코드, 가입 결과 — 이미 가입된 이메일은 메일 확인이 켜져 있으면 에러 없이 identities 빈 user 로 와서 AUTH_EMAIL_TAKEN 으로) · 세션 `signInWithEmail`·`signUpWithEmail`. Supabase "Confirm email" 이 켜져 있어(12/27 공개 설정 확인) 가입하면 "확인 메일을 보냈어요" → 링크 누른 뒤 로그인. 확인 링크가 돌아올 곳은 없음 TODO(소윤·재현). devLogin 자동 로그인은 개발 전용 그대로(앱을 켤 때 저장된 세션이 없을 때만). 카카오는 기획 결정 뒤
- [x] **T5a-4** (12/27 하영 에뮬레이터 제보) 저장 뒤 흐름 고침: 저장 완료가 개발용 stub 이라 "← 뒤로"가 **이미 비워진 기록 단계**로 돌아가 저장이 막히던 문제. 저장 완료 = 요약 + 더 수정하기·홈으로·경험 보기·(정리 확인), 뒤로가기·제스처 = 홈으로 (로직 `useRecordSaved` · view `RecordSavedScreen`, ROUTING v0.3.14). 나가는 길은 기록 단계 화면을 먼저 다 걷고(dismissAll) 이동. 저장이 막히면 빠진 칸을 눌러 그 단계로. 공개 상태 실패에 다시 불러오기·코드 표시. 에뮬레이터(가짜 세션)에서 저장 → 뒤로 = 홈 → 다시 기록하기 = 빈 1단계, 더 수정하기, 경험 보기 → 공개 설정 → 미리보기 → 익명으로 공개 → 확인
- [x] **T1-c** (12/28) 오래 켜 둔 뒤 "불러오는 중…"에서 끝없이 멈추던 문제: 모든 서버 요청 15초(관련 경험 60초)·토큰 확인 10초·Supabase 15초 시간 제한 (`src/api/timedFetch.ts`). auth lock 은 안 넣음(2.121 부터 폐기 예정, lockless 권장). 에뮬레이터 시계는 루트가 막혀 못 바꿈 → 토큰 대기가 안 끝나는 경우는 테스트로
- [x] **기준선** (12/28) main(#44~#49) merge, CardQa `type` 삭제·새 칸(익명 닉네임·나도 궁금해요·👍·답변 수정됨·작성일·answer_hidden) 반영 — **`status` 는 생성 타입에 남아 있음(waiting·answered)**, 손 타입 9개(공식 활동·공개·연락처)를 자동 생성 타입으로 교체, 카드 상세에 "신고한 답변이에요"
- [x] **REC-04a-①** (12/28) 칩 직접 입력 2~12자 + 연락처 검사 real (`src/api/real/pii.ts`, `src/features/record/useDirectChip.ts`). 서버 실패면 막지 않고 추가. 에뮬레이터·Node real 확인
- [x] → **1차 N2** 로 옮김 (12/29). 원래 줄: **회의 뒤 1순위 후보: 알림 권한 요청 + 리마인드 제안 (REC-07a-④·09-④)** — 숨은 버그: `draftReminder.ts`(2일째 "쓰다 만 기록" 로컬 알림)는 **알림 권한이 있을 때만 예약**하는데 앱 어디에도 권한 요청이 없어 사실상 안 뜸. 명세대로 리마인드 "받기" 때 권한을 물으면(처음 한 번) 이 알림도 같이 살아남. 같이: `notification_setting.reminders` 저장, 푸시 토큰 `push_device` upsert(P2-T10b)
- [x] **ARC-01·02** (12/28 하영 요청) 내 경험 탭 real: 내 경험 N | 담은 질문 N (`?section=`), 최신 기록순/장르별, 작성 중(폰 draft → 이어서 쓰기), 📌 고정 맨 위, 경험 카드(상태·공개 범위·분야 태그, "이 경험에서 나온 질문 N ›", 누르면 경험 상세), ⋯ 메뉴(수정·추가 기록(진행 중)·이 경험의 질문·공개 설정·내보내기·고정·**삭제**). 담은 질문: 전체/해볼 것/상상해보기/해봤어요, 경험별 묶음, 관련 경험 보기·해봤어요·담기 해제, 해봤어요는 아래로. 경험 상세: 기록 내용 전부 + 수정하기·질문 N개 보기·공개 설정·추가 기록·내보내기·⋯. 로직 `useArchive`·`useExperienceMenu` / view `ArchiveScreen`·`ExperienceDetailScreen`. 저장소 `setPinned`·`deleteMine`(T5b 삭제 포함), `myQuestions.listAll`
  - 수정이 안 되던 원인: 칩 목록 전 자유 입력 한 일 칩("부스운영" 등)이 목록 밖이라 저장 검사에 걸리는데, 안내가 개발 패널에만 있었고 저장 버튼은 4단계부터. → 수정 모드는 **모든 단계에 저장하기** + 막힌 이유를 눌러 그 단계로, 예전 자유 입력 칩은 열 때 **직접 입력(custom_chips)으로 옮김** (`fieldsFromExperience`)
  - 에뮬레이터 real(읽기만): 목록 5개·질문 수·장르별·메뉴·담은 질문 2개·경험 상세·수정 모드 진입·빠진 칸 링크 → 4단계. 고정·삭제·수정 저장은 안 누름
  - TODO(기획): 작성 중 보관 명세 30일(POL-02) vs 지금 7일(CLAUDE.md 6장)
- [x] **REC-08·09·09a** (12/28 하영 요청) 기록 확인(정리 확인) 화면: 버블을 눌러 끄고 켜고 맞아요 때 저장, 더 적어보기 답, 원문, 수정할게요·건너뛰기 (`useRecordReview`·`RecordReviewScreen`, AI 는 `/summarize` 없어 고른 버블만). 진행 중 활동 상세: 흐름 요약 자리·회차 목록·+ 오늘 기록·끝으로 바꾸기 (`useActivityLogs`). 회차 기록 추가 DB 기준 (`useLogNew`·`LogNewScreen`, 저장소 `repos.logs`). 에뮬레이터 real 읽기만 확인, 저장은 안 누름. 자세한 것 `docs/spec/REC_점검.md` "12/28 오후 갱신"
- [x] **ARC-01 3D 블록 탑** (12/28, 3D 세션 L3 합침) `feat/3d-lab` 1bda288 을 merge, `docs/lab3d-handoff/ArchiveScreen.patch` 적용. 기본 3D, `?view=list` 로 리스트. `BLOCKS_SUPPORTED` 가 false 인 폰(지금 native 전부, expo-gl 전)은 늘 리스트. 나무 블록 = 폰 임시저장 + 진행 중 (TODO(디자인) D-10). 카드 버튼: 완성 → 경험 상세, 미완성 → 임시저장은 `/record`, 진행 중은 `/record/activity?editId=`. 앱은 `@/three`·`features/archive/blocks` 만 import, `src/three` 는 3D 세션 담당. 목록이 20개씩이라 탑도 불러온 20개까지만. 리스트 카드 ⋯·질문 링크를 카드 Pressable 밖으로 (웹 button 중첩 경고). 웹 real 확인: 6개 쌓임 → 길게 누르기 → 카드 → 이어서 작성하기 → 리스트 전환
- [x] **EXP 점검 + 붙이기** (12/28 저녁, 하영이 기능명세서 EXP·ANA·PUB·VAL·EXP-DT·ACT 붙여 줌) `docs/spec/EXP_점검.md` 요소별 표
  - ✅ EXP-02-⑥ 반응 칩 명세 2개 + 내 카드는 '도움이 됐어요 N' + 옛 반응은 글로 (서버 #51)
  - ✅ EXP-03 `/search` 찾아보기 real: 검색창·최근 검색(폰)·내 기록에서·담은 질문으로·장르로 둘러보기(`GET /activities/by-genre` #58) / 결과 묶음 + 필터 칩 + 더보기·더 불러오기 / 결과 없음 + 혹시 이 활동인가요(`suggestions`). 탐색 탭 머리말 '내 질문에서 / 찾아보기'. 로직 `useSearchScreen` / view `SearchScreen`. 에뮬레이터 real: '축제' 2개·'개발·IT' 4개·경영·마케팅 공식 활동·'멋쟁사자' → 멋쟁이사자처럼 대학
  - ✅ ANA-01-① AI 사용 범위 배너 + 자세히(01a) · ④ 나만 보기/공개용 탭·'새 문장 N/3'·새 문장 못 찾으면 '지금 기록으로는…' · ⑤ 다음에 해볼 것(담은 질문 → 관련 경험) · 01b '직접 수정'. 에뮬레이터 real 확인
  - 발견: 하영 계정 패턴 1개가 12/28 18:49 에 '아니에요'(hidden) — Claude 는 안 눌렀음, 하영 확인 대기
  - ✅ ACT-01·01a `/activity/[id]` (ROUTING v0.3.16, 하영 OK): 재현 #55 `page`·`save`. 정보·담기·해봤어요(공식 활동 미리 선택 draft)·후기·Q&A(화면 안 더 불러오기)·경험 적음(알려드릴까요·비슷한 활동·먼저 남기기). 찾아보기 공식 활동 행·장르·혹시 이 활동인가요 → 여기. 에뮬레이터 real: 멋쟁이사자처럼 대학(경험 적음) · 기록 미리 선택. 남은 것: 경로(서버 없음)·보관소 '담은 활동' 섹션·1단계에 공식 활동 이름 표시('연결됨'으로만 보임)
  - 보류 (회의 안건): `/reach`(VAL-01, 서버·기획 없음) · EXP-DT 내보내기(폰 3D 와 같은 빌드, 회의 뒤) · 반응 칩 2개(지은 확인) · Q&A 는 하영이 QA 명세 주면 같은 방식으로
- [x] **폰 3D (expo-gl)** (12/29 2차-a 빌드, 하영 OK) — 아래 12/28 계획대로 + 결과
  - **결과**: `npx expo install` expo-gl ~58.0.4 · expo-file-system ~58.0.18(r3f native polyfill 이 씀) · expo-print · expo-sharing · expo-device → `npm run android:build -- --no-bundler` 50초 BUILD SUCCESSFUL. `app.json` 은 그대로 (expo install 이 넣은 expo-sharing 플러그인 = 공유받기 전용이라 되돌림)
  - **처음 켰을 때 앱 전체가 죽음** → 원인: r3f native(CJS) 가 `require('three')` → `three.cjs` → `process.emitWarning` (Hermes 에 없음). 고침: `metro.config.js` resolveRequest 로 모든 플랫폼 `three` = `three/build/three.module.js` 한 벌 (3D 세션 메모 줄에 예외 1개 적음). 폰 번들에 three.module.js 하나, three.cjs 없음 확인
  - **3D 가 고장 나도 앱이 안 죽게**: 3D 모듈은 보관소 3D 보기일 때만 지연 로딩 (`features/archive/blocks/lazyBlockView.tsx`, React.lazy + 불러오기 에러 경계 → `onUnavailable('load')`), `/dev/lab3d` 도 지연 로딩. 시작 때 필요한 값은 `@/three/lite` (three 안 불러옴). 테스트 `lazyBlockView.test.tsx` "3D 모듈 import 가 throw 해도 리스트". three·r3f 를 `src/three` 밖에서 import 하는 곳 없음
  - **리스트 자동 전환**: `BlockScene onUnavailable` = 캔버스 에러 경계(error) · 에셋 실패(assets) · GL 10초 안에 안 뜸(timeout, `SCENE_START_TIMEOUT_MS`) · 불러오기(load) → 보관소가 리스트 + "이 폰에서 3D 를 띄우지 못했어요", 이번 실행 동안 기억 (`useBlocks3d`). 개발: 'GL 실패 흉내'·'3D 다시 시도'·HUD (`PERF_BUDGET` 와 비교, 넘으면 빨강, 1초에 한 번)
  - **에뮬레이터 확인 (-gpu host, 참고용)**: 탑 뜸 · 길게 누르기 → 카드 · GL 실패 흉내 → 리스트 → 다시 시도 → 탑. **HUD: draw 8/7 (예산 넘음) · tris 5.5k/20k · fps 59~60**. 웹(헤드리스 크롬, 실제 시간): draw 7/7 · tris 4.9k · fps 60
  - **3D 세션에 알릴 것**: 폰은 draw 8 — 웹과 데이터가 같은데 폰에만 임시저장 나무 블록이 하나 더 있음 → 나무 모양이 하나 늘면 묶음이 하나 늘어나는 듯 (SPEC 5장 '경험 수가 늘어도 draw call 은 늘면 안 된다'). 원인·고치기는 3D 세션 (src/three)
  - 12/29 하영 ①~④ 읽기 확인: ① 진행 중 '카테캠' + reminders 그 경험 화 14:27 ✅ ② profile 학교 '충남대'·전공·학년 값 있음 (지우기 전 상태로 보임 — 하영 확인) ③ 더 적어보기 답 1개 저장 ✅ ④ 담은 활동 1 (멋쟁이사자처럼 대학) ✅
  - 남은 것: 실기기 성능표(P6-T1, SPEC D7) · 헤드리스 크롬 `--virtual-time-budget` 은 10초 타이머를 먼저 돌려 timeout 으로 리스트가 됨 (확인 도구 문제, 실제 시간이면 정상)
  - 패키지: `npx expo install expo-gl` → SDK 58 표(`expo/bundledNativeModules.json`)와 공식 문서 권장 **`~58.0.4`**. `expo-asset ~58.0.21` 은 이미 있음. r3f 9.8.2 peer = `expo-gl >=11`, `expo-asset >=8.4`, `expo-file-system >=11`(모두 optional), `react >=19 <19.4`(우리 19.3 ✅), `react-native >=0.78`(0.88 ✅) → `expo-file-system` 도 `npx expo install` 로 SDK 58 버전(`~58.0.18`). 근거: docs.expo.dev gl-view (v58.0.0), r3f 설치 문서 React Native 절
  - 코드: `src/three/r3f.native.ts` 에서 `@react-three/fiber/native` (r3f 문서: native 는 이 경로로), `BlockScene.native.tsx` 를 웹 BlockScene 과 같은 props 로. metro `assetExts` 에 png·jpg·glb 는 이미 기본+glb ✅. GLB 안 텍스처는 RN 에서 사라지는 문제 → 지금처럼 형태 GLB·텍스처 PNG 분리 유지 (SPEC 8장). **3D 세션 담당 (`src/three`)** — 앱 쪽은 `ArchiveScreen` 의 리스트 전환만
  - 개발 빌드 **다시 만들어야 함**: expo-gl 은 네이티브 모듈인데 12/20 개발 빌드엔 없음 (Expo Go 엔 들어 있지만 우리는 개발 빌드). `npm run android:build` (JDK 17). 예상: gradle 캐시가 있어 5~15분 (실측 아님, 첫 빌드 기준 추정). 빌드 뒤 에뮬레이터에 다시 설치
  - 에뮬레이터: **`-gpu host` 필수로 본다** — 소프트웨어 렌더링(swiftshader)이면 GL 은 떠도 fps 숫자가 무의미 (SPEC 5장). r3f 문서는 iOS 시뮬레이터 GL 이 불안정하다고 경고 → iOS 는 실기기(iOS 16+)로. 성능 숫자는 실기기로만 (SPEC D7)
  - **GL 실패 → 리스트 자동 전환: 지금 구조로는 안 됨.** `BLOCKS_SUPPORTED` 는 플랫폼별 상수라 "이 기기에서 실제로 GL 이 떴는지"를 모름. expo-gl 문서에 실패 콜백(onError)이 없음 (`onContextCreate` 만). 필요한 것: ① BlockScene props 에 `onUnavailable()` 추가 — 에러 경계(렌더 에러)·`onCreated` 가 N초 안에 안 오면(타임아웃)·`gl instanceof WebGL2RenderingContext` 아니면 부름 ② ArchiveScreen 은 `blocksFailed` 상태로 `view='list'` + 토글 숨김 (주소 `?view=` 는 그대로, ROUTING 안 바뀜) ③ 같은 실행 안에서는 다시 시도 안 함
  - 성능 재기: 이미 있는 `onStats`(`gl.info.render.calls`·`triangles`·fps, `src/three/parts.tsx` useStats) 를 개발 모드 HUD 로 폰에서도 띄움 → SPEC 5장 예산 draw call ≤ 7·삼각형 ≤ 20k·fps 60 목표/30 하한. 경험 8/20개(첫 쪽)로 재고, 기기·출시연도와 함께 SPEC D7 표에. 에뮬레이터 `-gpu host` 숫자는 참고만, 판단은 실기기
  - 완료 기준: 개발 빌드 에뮬레이터에서 탑·길게 누르기·카드 / GL 을 일부러 실패시키면(예: 개발 플래그) 리스트로 / draw call ≤ 7
- [x] **탑 전용 조회** (12/29 하영 OK) 내 경험 가볍게 전부 `repos.archive.listBrief` (id·이름·분야·상태·공개 범위·created_at, 최신순, 상한 `EXPERIENCE_BRIEF_MAX` 500 TODO(기획)) → 3D 탑(`features/archive/useTower.ts`, ⋯ 메뉴는 목록에 없으면 단건 조회)·알림 설정의 진행 중 활동 목록이 같이 씀. 보관소 목록(20개씩)은 그대로. 키 `archive.brief` 는 `archive` 아래라 저장·수정·삭제·고정·공개 뒤 같이 새로 고침. 공개 범위는 탑 태그에 필요해서 넣음. 테스트 `archive.test.ts`
- [x] **T6b** (12/27~28 담기·메모·해봤어요·done_answer real. 더 적어보기 답 화면은 **1차 N8**) 질문 담기·메모·해봤어요·`notify_on_related` (DB update, 컬럼 권한 db/002) + 더 적어보기 답 화면 `/question/[id]/answer` (`POST /questions/{id}/answer`, 답하면 다시 만들기 +1)
- [x] **T6c** (12/27 T7b 줄에서 real) 관련 경험 `POST /related` (서버, 웹은 CORS 허용 뒤)
- [ ] ~~**T6** 질문~~ → T6a·T6b·T6c 로 나눔 (12/27). 원래 줄: `question`·`question_batch` 읽기, 담기·메모, `/questions/regenerate`·`/retry`·`/{id}/answer`, `/related`
  - **T6 계획 때 정할 것 (12/26)**: 기록 저장 뒤 `question_batch` 행이 **아예 없는** 상태. batch 는 서버가 저장 웹훅을 받아야 생기고(DB 트리거 → pg_net, 실패해도 다시 안 보냄), 서버가 없으면 안 생긴다 → 나중에 켜진 서버의 sweep(5분마다, 저장 1분 뒤부터, 20개씩)이 만든다. 명세엔 `pending`/`done`/`failed` 만 있음. 하영 기본 생각: "batch 없음 = 준비 중, 일정 시간 지나면 '아직 준비 중이에요' 안내". 재현 확인: Vault `server_base_url` 이 가리키는 곳, 지금 팀 DB 를 sweep 하는 서버가 있는지 (있으면 저장 때 실제 LLM 호출)
- [x] **T7** (12/27 T7a·T7b, 12/28 EXP-03 찾아보기) 탐색·카드: `GET /cards`, `GET /cards/{id}`, `/reactions`, `/search`
- [x] **T8** (12/27 위 T8 줄) 공개: `/publish/preview`·`/confirm`(409 STALE)·`/settings`·`/unpublish`·`/status`
- [x] **T9** 분석 real (12/28, 재현 안내: main #53 분석 v3·#54 선택 기준·#58 받고 타입 다시 뽑기): main 합침(충돌 없음) · `app-types/server-api.ts` 는 main 의 b055a07 판(재현 재생성, 실행 중 서버 openapi 와 같은 주소 확인) · `npm run gen:types:supabase` (011 `done_answer`·012 활동 담기). 저장소 `real/analysis.ts` — `POST /analysis`(force)·`/feedback`·`/criteria/feedback`·`/criteria/retry`. 화면 `/analysis` = `useAnalysisScreen` + `AnalysisScreen`: 잠김(기록 3개 미만) · 패턴 처음 3개 + 더보기 · 근거 → 경험 상세 · 맞아요/수정할게요(1~60자)/아니에요/아직 모르겠어요 · 다시 묻는 카드(근거 늘었음·새 기록 N개) · 새 기록 있으면 다시 분석 · 선택 기준 문장(나만 보기·공개용, 아니에요 = 새 문장 하루 3회 `ANALYSIS_CRITERIA_LIMIT`). 응답은 캐시만 고쳐 `/analysis` 를 다시 안 부름. 시간 제한 60초(`ANALYSIS_TIMEOUT_MS`), 💰 카운터는 `/analysis`·`/criteria/retry` 만 (feedback 은 Claude 안 부름). 에러 코드 16개로 (`ANALYSIS_CRITERIA_LIMIT`·`WRITE_RESTRICTED`). 에뮬레이터 real: 기록 6개 → 패턴 1개·근거 3개 (선택 기준은 패턴 2개부터라 안 보임), 응답 버튼은 안 누름
  - 12/28 이어서: ✅ 해봤어요 답 `done_answer` (B-08) · ✅ 홈 분석 카드 (`useAnalysisCard` + `AnalysisCard`, DB `analysis_run`·`analysis_pattern` + 기록 수만 — 저장된 분석이 없으면 한 줄 없이 '분석 보러 가기', 3개 미만 잠김) · ✅ 보관소 머리말 '내 분석' → `/analysis` (ROUTING 8장 결정 대기) · 분석 결과 5분 캐시(`ANALYSIS_STALE_MS`)
  - 남은 것: 보관소 '내 분석' 섹션 자체(결정 뒤), 반응 칩 새 2개(B-07, 011)
  - 발견: 앱을 몇 시간 켜 둔 뒤 에뮬레이터에서 로그아웃 상태가 됨 (다시 켜면 자동 로그인 됨). 추정: 서버 401 → `onUnauthenticated` 가 signOut (session.tsx). → 12/28 원인 확인: **서버 401** (앱은 아직 유효하다고 본 토큰을 서버가 거절, 개발 로그 '갱신 성공으로 로그아웃 막음 GET /v1/search·POST /v1/analysis'). 고침: 서버 401 이면 `refreshSession` 1번(동시 401 은 1번으로 묶음, 10초 제한) → 같은 요청 1번 다시 → 또 401 이면 로그아웃 (`client.ts`, `authRefresh.test.ts`). 개발 로그 `[세션]` 에 '갱신 성공으로 로그아웃 막음'·'갱신 실패'·Supabase 이벤트(SIGNED_OUT 등) — 다음에 나면 원인이 서버 401 인지 Supabase 갱신 실패인지 보임
- [ ] **T10** 프로필·알림함·알림 설정·회차 기록 (DB 직접) → 회차 기록은 T5c 로 끝남, 나머지는 아래 **1차** 로 나눔 (12/29)
- **1차 (12/29 하영 OK)** — 빌드 없이 앱만으로. Task 하나 = 커밋 하나, 로직 훅 + view (2.9). DB 쓰기: 내 계정의 알림 설정·리마인드·알림 읽음은 Claude 가 에뮬레이터에서 눌러 확인 후 **원래 값으로 되돌림**. 프로필 수정·남이 보는 것·💰·삭제는 하영이 누름
  - [x] **N1** ROADMAP 맞추기 (체크박스·현재 위치)
  - [x] **N2** (12/29) 알림 권한 + 리마인드 (REC-07a-④·09-④): 리마인드 "받기" 때 권한 처음 한 번(안드로이드 채널 먼저), 허용 직후 draft 2일째 알림 다시 예약, 거부해도 `notification_setting.reminders` 저장 + "폰 알림은 꺼져 있어요 · 설정 열기". `/settings/reminder/[experienceId]`
    - **실제 경로**: 저장소 `repos.settings` (`src/api/real/notificationSettings.ts` 읽기 maybeSingle·쓰기 upsert, jsonb 는 한 활동 키만 바꾸고 다른 키 보존 `dbMappers.withReminder`) · 순수 함수 `features/notifications/reminder.ts`(KST 요일·시각, 기본값 = 처음 기록한 요일·시각, 시간 다듬기) · 권한 `permission.ts`(물어봤음 표시는 폰 AsyncStorage `push-permission-asked`, 허용 직후 `rescheduleDraftReminder`) · 로직 `useReminderEditor` · view `ReminderScreen`·`ReminderPrompt`(저장 완료·경험 상세)·`PermissionNote` · 테스트 `reminder.test.ts`
    - 에뮬레이터 real: 권한 창 → 허용 → `{days:[1],time:'15:51'}` → 월·수 21:00 저장 → 권한 거부 상태에서 저장 + 안내·설정 열기 → 알림 끄기. **되돌림**: reminders `{}` (원래는 행이 없었음 — 행은 기본값으로 남음), 폰 알림 권한 허용으로 다시. 저장 완료 상자는 real 저장이 💰 라 하영 확인 대기
  - [x] **N3** (12/29) 알림 설정 `/settings/notifications` — 앱 푸시 전체 · 종류별 6개 · 진행 중 활동 리마인드 목록(→ N2 화면). **방해 금지는 넣지 않음** (ROUTING 4.7 '11/24 없음', 서버도 quiet_* 안 읽음)
    - **실제 경로**: `repos.settings.update` (types 는 그 키만: 끔 = false, 켬 = 키 지움 `dbMappers.withType`) · 분류 목록 `features/notifications/categories.ts` = 안드로이드 채널 한 곳에서 (증빙·기타 숨김) · 로직 `useNotificationSettingsScreen` · view `NotificationSettingsScreen` · 미뤄둔 경험 끄면 폰 로컬 알림도 (`draftReminder.setDraftReminderOn`, 폰 표시 `draft-reminder-off`) · 테스트 `categories.test.ts`
    - 같이: 서버 분류 `moderation`(신고·이용 제한)·`activity_new` 가 앱 채널에 없던 것 추가 → `androidChannels.test.ts` 가 서버 `NOTIFICATION_CATEGORIES` 를 읽어 같은지 검사. **채널 추가는 이미 깔린 폰에선 앱 시작 때(권한 있으면) 생김**
    - 에뮬레이터 real: 질문/답변 끔 → `{qa:false}` · 푸시 끔 → `push_enabled:false` · 미뤄둔 경험 끔·켬 · **되돌림**: `push_enabled:true`, `types:{}` (원래 값)
    - 남은 것: ~~진행 중 활동 목록은 보관소 첫 쪽(20개)에서만~~ (12/29 listBrief 로 해결), 글자 줄을 눌러도 스위치는 안 바뀜(디자인 때)
  - [x] **N4** (12/29) 알림함 `/notifications` — `notification` 직접 읽기(최신순 20개씩, cursor `created_at|id`)·읽음 처리(RLS `notification_update` + `grant update (read)`, db/002:58)·모두 읽음·당겨서 새로고침, 누르면 `deeplink.ts` 표대로(갈 곳이 알림함이면 읽음만). 푸시를 눌렀을 때도 `notification_id` 로 읽음 (`notificationRouting.ts`, 로그인 전이면 뒤에)
    - **실제 경로**: 저장소 `repos.inbox` (`src/api/real/inbox.ts`, 문구용 내 활동 이름은 `experience` 한 번 더 읽어 붙임 — new_question·reminder·helpful 만) · 문구 `features/notifications/inboxText.ts` (서버 `text.py` 와 같은 글 — 서버 주석 "알림함 문구는 앱이 만든다") · 로직 `useInboxScreen` · view `InboxScreen` · 개발용 가짜 알림은 `DevFakeNotifications`(__DEV__) · 안 읽은 수 `useUnreadCount` (홈 종 배지는 N6) · 테스트 `inbox.test.ts`
    - 에뮬레이터 real: 하영 계정 알림 1개(related_found) 누름 → 질문 화면 + read true · 모두 읽음 → true · **되돌림**: 개발용 '모두 안 읽음으로' 로 read false (원래 값)
    - ROUTING 5장 표에 없는 것 (지금은 표대로 알림함에 머묾): `helpful` 은 이제 payload `experience_id·qa_id` 가 있음(db/009) → `/card/{id}?qa=` 후보 · `activity_new`(db/012) → `/activity/{activity_id}` 후보 · 신고 알림 6종 → 알림함. → **12/29 하영 OK**: helpful → `/card/{id}?qa=`, activity_new → `/activity/{id}` (ROUTING v0.3.19, deeplink.ts·테스트)
  - [x] **N5** (12/29) 내 프로필 탭 + `/profile-edit` — 닉네임·학교·전공·학년·한 문장(공개/나만/미입력)·받은 질문 공개 여부·프로필로 공개한 경험, 편집은 바꾼 칸만 update. 학교 인증 전엔 '남에게 보일 칸' **켜기만 잠금**(켜진 건 끌 수 있음 — 프로필 공개를 서버가 403 으로 막음 `publish/router.py:117`), 셋 다 공개면 "특정될 수 있어요"
    - **실제 경로**: 저장소 `repos.myProfile` (`src/api/real/myProfile.ts`, 쓰기 칸은 `dbMappers.toProfileUpdate` = grant update 칸만, 23505 닉네임 중복 → NICKNAME_TAKEN) · 순수 함수 `features/profile/profileForm.ts` · 로직 `useMyProfileScreen`·`useProfileEdit` · view `MyProfileScreen`·`ProfileEditScreen` · 글자 수 `limits.ts PROFILE_*`(DB check 와 같음) · 테스트 `profileForm.test.ts`
    - 에뮬레이터 real **읽기만**: 탭(닉네임·미입력·인증 안내) · 편집(스위치 5개 잠김, 글자 넣고 저장 없이 닫기). **real 저장은 하영이 누름**: 프로필 탭 → 프로필 편집 → 학교에 글자 → 저장 → 탭에 '나만'으로 보임 → (원래대로 하려면) 다시 지우고 저장
    - 12/29 점검: 비운 칸은 이미 `null` 로 update 에 들어감 (`profilePatch` 빈 글 → null, `toProfileUpdate` 는 undefined 만 뺌). 추가: **값이 없는 칸은 공개도 꺼짐** (`effectiveShow`, 화면 스위치도). 테스트 '값 있음 → 비움 → null', '안 건드린 칸은 patch 에 없음'. 다른 편집도 같은 패턴 확인: 기록 수정은 칸 전체를 보내고 장소·끝 달·한 줄은 `blankToNull`, 보강은 빈 글 빼고 객체째, 조건은 빈 축 빼고 객체째 / 질문 메모·해봤어요 답 빈 글 → null / 리마인드 끄기 → 키 삭제
    - 남은 것: 전공 계열·학년 고르는 값 TODO(기획), 프로필로 공개한 경험은 보관소 첫 쪽(20개)에서만, 남의 프로필 `/user/[id]` 는 서버 `GET /profiles/{id}` 대기(소윤)
  - [x] **N6** (12/29) 홈 — 알림(안 읽은 수) · 기록하기 · 3D 자리(P5) · 이번 주 기록 체크(한국 시간, 월요일 시작 TODO(기획) — 새 기록 저장한 날 + 회차 날짜) · 미뤄둔 경험(폰 임시저장 → `/record`, 이번 주 회차 없고 이번 주에 처음 쓴 것도 아닌 진행 중 → `/experience/[id]/log/new`) · 질문 2개(해볼 것·상상해보기 중 해봤어요 안 한 최신 — 고르는 규칙 TODO(기획)) + 더보기 → `/explore?experienceId=` · 분석 카드
    - **실제 경로**: 저장소 `repos.home.week` (`src/api/real/home.ts`, experience 는 진행 중 + 이번 주 것만, experience_log 는 이번 주만) · 순수 함수 `features/home/week.ts` (`kstWeek`·`recordedDays`·`deferredActivities`) · 로직 `useHome` · view `HomeScreen` · 키 `homeWeek` 는 `archive` 아래라 기록 저장·삭제 때 같이 새로 고침, 회차 저장 때도 · 테스트 `week.test.ts`
    - 에뮬레이터 real (읽기만): 알림 ● 1 · 월 ●(AISW 12/28 저장) · 미뤄둔 경험 = 임시저장 '멋쟁이사자처럼 대학' + 테스트용3 (AISW 는 이번 주에 처음 써서 빠짐) · 질문 2개 · 알림 → 알림함, 테스트용3 → 오늘 기록 시트
    - 남은 것: 홈 알림 카드 "안 본 반응 1개" TODO(기획) (CLAUDE.md 16장) · '정리 보기' 바로가기 뜻 TODO(기획) · 더 적어보기 질문(write_more)은 N8 에서 · 3D 는 P5 T4
  - [x] **N7** (12/29) 설정 `/settings` — 알림 설정 › · 로그아웃(확인 창 → 이 기기 `push_device` 행 지우기 → signOut, 지우기가 실패해도 로그아웃은 진행) · 앱 버전 · __DEV__ 세션 패널
    - **실제 경로**: 로직 `features/settings/useSettings` · view `SettingsScreen` · 기기 id `features/notifications/pushDevice.ts` (폰에 `push-device-id` UUID 한 번 — 2차 빌드 토큰 upsert 도 이 id) · `repos.settings.removeDevice` · `session.tsx signOut` 이 부름
    - 에뮬레이터 real: 설정 → 알림 설정 이동 · 로그아웃 확인 창 → welcome → 개발 계정으로 다시 로그인. push_device 는 행이 없어 지울 것 없음 (2차 때 실제 확인)
    - 고친 것: mock 알림함이 `navigation/screens` 를 import → session → pushDevice → `@/api` 순환이 생겨 테스트 묶음 6개가 못 돌던 것 (mock 은 id 를 글자로)
    - 남은 것: 계정(탈퇴·약관·개인정보 처리방침) TODO(기획)
  - [x] **N8** (12/29) 더 적어보기 답 `/question/[id]/answer` + 홈 '더 적어보기'(답 안 한 write_more 최신 2개, REC-08-② "넘긴 질문은 홈에 남음") + 보관소 '담은 활동'
    - **실제 경로**: 답 로직 `features/question/useQuestionAnswer` · view `QuestionAnswerScreen` (서버 `POST /questions/{id}/answer`, 내 write_more 만 1~80자, **Claude 안 부름** — server questions/service.py answer_question) · 담은 활동 `repos.activities.saved` (`GET /v1/activities/saved`, `mappers.toSavedActivities`) · 훅 `useSavedActivities('담은 질문' 열 때만)` · 활동 담기·빼기 때 목록 새로 고침 · 보관소 `SavedActivitiesPart` · 테스트 `activityPage.test.ts`
    - **주소를 늘리지 않음**: '담은 활동' 은 새 탭(`?section=activities`) 대신 '담은 질문' 영역 위 묶음. 따로 탭이 필요하면 ROUTING 먼저
    - 에뮬레이터 real (읽기만): 홈 '더 적어보기' 2개(AISW마에스트로) → 답하기 시트(빈 칸·0/80·저장 꺼짐) → 저장 없이 닫음 · 담은 활동은 하영 계정 `{"items":[]}` 라 안 보임(맞음)
    - **하영이 누를 것**: ① 홈 → 더 적어보기 질문 → 한 줄 → 저장 → 홈에서 빠짐 ② 찾아보기 → 활동 페이지 → 담기 → 내 경험 → 담은 질문 → 위에 '담은 활동 1' → 누르면 활동 페이지
- **Q&A (12/29 하영 OK, 명세 3.3 QA-01~05a)** — 대조표 `docs/spec/QA_점검.md`, ROUTING v0.3.20
  - [x] **Q0** 문서: QA_점검(서버 동작 코드 근거), 명세_차이 B-19·B-20, ROUTING(ask 전체 화면·`?answerTo=`·`/report?targetType=`·`/report/[id]`·5장 content_deleted·옛 answer 주소 replace)
  - [x] **Q1** (12/29) 데이터 층 real — `src/api/real/qa.ts` (ask·edit·remove·answer·deleteAnswer·curious·helpful / report·deleted), 응답은 `CardQa` 그대로 받아 카드 상세 캐시의 그 질문만 갈아끼움 (`features/qa/hooks.ts patchCardQa`, 나도 궁금해요는 먼저 바꾸고 실패하면 되돌림). mock 은 서버 규칙 흉내(내 카드 400·답변 뒤 수정 403·답변마다 👍 1번·신고 즉시 숨김·글쓰기 제한). 글자 수·라디오 5·신고 사유 4 는 서버 constants.py 와 같은지 `choices.test`. 옛 `QA_TEXT_MAX 100`·유형 칸 삭제. real 공개 카드 20장엔 Q&A 0개 (읽기 확인)
  - [x] **Q2** (12/29) QA-01 카드 Q&A — 로직 `features/qa/useCardQa.ts`, view `screens/QaSection.tsx`, 순수 `format.ts`(작성일 7일 안 상대·그 뒤 한국 날짜, 닉네임으로 고른 임시 그림 B-20, ⋯ 메뉴 규칙, 비슷한 경험 = `/search?q=` B-21). 나도 궁금해요(내 질문·작성자는 숫자만), 작성자 답변 배지·수정됨·👍(답변마다, 작성자는 수만 + 받은 이유), 신고한 답변 표시, `?qa=`·`?answerTo=` 로 스크롤·강조. 카드 헤더 신고 버튼은 뺌 (서버는 Q&A 신고만). mock 웹 + real 빈 상태 확인
  - [x] **Q3** (12/29) QA-02 질문 남기기 (전체 화면) · 내 질문 수정 `?edit=` — 로직 `features/qa/useQaAsk.ts`, view `QaAskScreen`. 카드 이름, 10~500·글자 수, 예시(TODO 기획), '답변이 달리면 수정·삭제 못 해요', 보내기 전 `/pii-check` → 있으면 '지우기' 확인 후 멈춤, 한도·질문 받기 꺼짐·글쓰기 제한·답변 뒤 수정 글 (`format.qaWriteErrorText`), 쓴 게 있으면 '작성을 그만둘까요?'. mock 웹: 짧은 글 → 안내, 연락처 → 지우고 멈춤, 보내기 → 카드에 '방금', ⋯ → 질문 수정. real 보내기는 하영
  - [x] **Q4** (12/29) QA-04 내 카드 (작성자) + 04a·b·c — '답변을 기다리는 질문 N개', 답변 없는 질문에 '답변 달기' → `?answerTo=` 화면 안 상태: 아래 입력창(`features/qa/useAnswerComposer`·`screens/AnswerComposer`, 대상 질문 한 줄 + ✕ '작성을 그만둘까요?', 1~500·글자 수, '모두에게 공개돼요', 보내기 전 연락처) + 목록에서 그 질문 스크롤·강조. 내 답변 ⋯ → 수정(원래 답 채움, '수정됨')·삭제 확인(👍·이유도 지워짐). 작성자는 궁금해요 숫자만·받은 이유 보임·받은 질문 신고. 옛 `/card/[id]/qa/[qaId]/answer` → `?answerTo=` Redirect. iOS 키보드 가림 방지. mock 웹: 옛 주소 → 입력창 → 등록 → 수정됨 → 삭제 → 기다림
  - [x] **Q5** (12/29) QA-03 도움이 된 이유 (시트) — 로직 `features/qa/useHelpfulForm`, view `HelpfulScreen`, 규칙 `format.helpfulProblem`. 라디오 5개(서버와 같은 글자, choices.test), '기타'만 80자 필수, 남긴 이유는 작성자에게만·누가 남겼는지 안 보임·바꿀 수 없음 안내, 이미 남겼으면(409·iHelpful) '이미 남겼어요'. 남기면 그 답변 👍 +1. mock 웹: 기타 → 글 → 남기기 → 👍 1
  - [x] **Q6** (12/29) QA-05 신고·차단 (시트 `/report?targetType=&targetId=`) + 05a 글 삭제 안내 (`/report/[id]`, 알림 `content_deleted` → 여기, deeplink.ts) — 로직 `features/qa/useReportForm`, view `ReportScreen`·`DeletedReportScreen`, 규칙 `format.reportProblem`. 사유 4개(기타 80자), 차단 체크, 신고 뒤 카드 상세·활동 페이지 Q&A 다시 받기(서버가 숨겨서 줌, 주소에 카드 id 를 안 넣으려고), 차단이면 afterBlock. 모르는 대상은 '질문·답변만 신고할 수 있어요'. mock 웹: 답변 신고 → '신고한 답변이에요', 삭제 안내 글·사유·횟수, 없는 id → 안내. **real 신고는 누르지 않음** (운영 검토 대상)
- [x] **개발용 계정 전환** (12/29) `.env.local` `EXPO_PUBLIC_DEV_LOGIN_EMAIL_2`·`_PASSWORD_2` (하영이 나중에 넣음) → 설정의 개발용 패널에 '계정 1 ↔ 계정 2 (지금: 계정 N)' (`session.devSwitchAccount`: 이 기기 push_device 지우고 로그아웃 → 다른 계정 로그인 → 가드대로). 값은 `src/auth/devLogin.ts` 한 곳에서만 (eslint 접두어 규칙이 _2 도 막음), `check:secrets` 에 _2 추가, 값 없으면 버튼 숨김. 가입은 안 함. 테스트 `devLogin.test.ts`
- **2차-a (12/29 끝)** expo-gl·expo-print·expo-sharing·expo-device 빌드 → 폰 3D(위)·EXP-DT 내보내기. **2차-b (대기)** 푸시 토큰·EAS projectId·Firebase · **`react-native-svg` 넣고 아이콘을 PNG → SVG 로 전환**(지금은 1~4배 PNG + `tintColor`, `<Icon>` 안만 바꾸면 됨) · **프로필 사진 바꾸기(PRF-02b)**: 사진첩 패키지(expo-image-picker) + 소윤 사진 저장소·`profile` 사진 칸(S-11) — Expo·Firebase 계정 명의 정해지면
  - **EAS 빌드로 바꿀 때 (2차-b)**: 지금 `npm run android:release` 가 하는 `check:release` 를 EAS 빌드 훅에도 건다 — `package.json` 의 `eas-build-post-install` ([npm hooks](https://docs.expo.dev/build-reference/npm-hooks/). `pre-install` 은 npm install 전이라 검사에 쓰는 `typescript` 가 아직 없음). 개발 빌드까지 막지 않게 배포용 프로필일 때만. 플레이에 올릴 AAB(`bundleRelease`)를 로컬에서 만들 때도 같은 검사를 거치게
- ~~**2차 (1차 뒤 하영 OK)** — 새 개발 빌드 한 번: expo-gl(폰 3D) · expo-print·expo-sharing(EXP-DT) · 푸시 토큰(T10b, EAS projectId·FCM — eas login·Firebase 는 하영 계정 단계)~~
- [ ] **T10b** 원격 푸시 (P1-T7 에서 옮김): 푸시 토큰 → `push_device` upsert(시작·포그라운드 복귀, 로그아웃 시 delete) · 서버 알림 코드(`jaehyun/notification` 머지 필요) · FCM v1(Firebase)·APNs(유료 Apple Developer) 인증 정보 · EAS projectId
  - 완료 기준: 서버가 보낸 실제 푸시를 개발 빌드에서 눌러 5장 표대로 이동
- [x] **T11** 서버 미구현 7개는 mock 저장소로 (`/profiles/{id}`·`/summarize`·`/flow-summary`·`/qa`·`/qa/{id}/answer`·`/qa/{id}/helpful`·`/reports`). 서버가 생기면 저장소만 교체
  - 12/22 완료. **실제 경로**: 인터페이스 `src/api/repositories.ts` (영역 10개: cards·questions·analysis·publish·activities·pii + 서버 미구현 profiles·recordAi·qa·reports) · mock `src/api/mock/index.ts`(`createMockRepos`, fixtures → mappers, 쓰기는 메모리) · 설정 `src/api/mock/config.ts`(지연 300ms, `setMockDelay(0)` 테스트용, 규칙 에러용 특별 id `MOCK_SPECIAL_ID`) · 고르는 곳 `src/api/index.ts`(`repos`, 지금 전부 mock, 영역별 TODO 에 real 로 바꿀 Task) · 테스트 `src/api/mock/mock.test.ts`
  - 흉내 내는 에러: 없는 id `NOT_FOUND` · 질문 받기 꺼짐(`card-2`) `FORBIDDEN` · Q&A 글자 수·연락처 `VALIDATION_FAILED` · Q&A 카드당·하루 한도 · 도움 이유 카드당 1번 · 답하기는 카드 주인만(`qa-3`) · 정리 확인 실패(`exp-ai-fail`) `AI_UNAVAILABLE` · 공개 확정 STALE(`exp-stale`) · profile 공개 `PROFILE_VERIFICATION_REQUIRED` · 관련 경험 0개(`q-empty`) · 다시 만들기 한도 `QUESTION_REGEN_LIMIT`(더 적어보기 답하면 +1) · 차단하면 안 보임(`user-blocked`)
  - real 구현은 서버 주소를 받은 뒤 T5~T10 에서 영역별로. Supabase 직접 경로 mock 은 초대 오면 T1 Supabase 절반과 같이
- [ ] **T12** iOS 개발 빌드 (P1-T7b 의 iOS 몫, P2 후반): ① Xcode 설치(App Store) + `sudo xcode-select -s /Applications/Xcode.app` + 시뮬레이터 하나 ② `ios.bundleIdentifier` 임시값 (ROUTING R-10, 안드로이드와 같은 이름) ③ `npx expo run:ios` 로 시뮬레이터 ④ 내 아이폰에 **무료 Apple 계정(Personal Team)** 으로 설치: 아이폰 개발자 모드 켜기 → `npx expo run:ios --device`. 무료 계정은 설치 후 7일 지나면 다시 설치해야 함 ⑤ **원격 푸시는 유료 Apple Developer(연 $99) 필요** — APNs 키가 있어야 해서 무료 계정으론 확인 못 함 (로컬 알림은 됨)
  - 완료 기준: 시뮬레이터·내 아이폰에서 `drunkengenz://card/card-1` 열림 + 뒤로 = 홈, 로컬 알림 눌러 이동, 실제 데이터 화면(T4~)이 안드로이드와 같게 보임. 원격 푸시는 유료 계정이 생기면 T10b 에서

각 Task 완료 기준: 해당 stub 화면들에 실제 응답 표시 · 에러 코드별 동작 확인(404 → `<Unavailable />` 등) · **화면 파일에 `supabase`·`fetch` import 0개**

---

## P3. 토큰·부품

**목표:** 화면을 만들 때 필요한 부품이 전부 미리 있다. 화면 작업은 조립만.

- [x] **T1** (12/31) 피그마 변수 JSON → `src/theme/` (1층 primitive / 2층 token). CLAUDE_DESIGN 2장. MCP `get_variable_defs` 대신 명금님이 주는 JSON 이 원본
  - **실제 경로**: 원본 `design/tokens/figma-variables_v{N}.json`(가장 큰 N) · `npm run tokens:gen` = `scripts/gen-tokens.js` → `src/theme/tokens.ts`(손으로 안 고침) + 바뀐 토큰 목록(비교 기준 `design/tokens/last-generated.json`) · 임시 용도 토큰 `src/theme/pending.ts`(TODO(디자인)) · 가져올 땐 `@/theme` · 테스트 `scripts/gen-tokens.test.js` (tokens.ts 가 원본과 다르면 실패)
- [x] **T2** (12/31) SUIT Medium·Bold 고정 파일 + `expo-font` (실행 중 `useFonts`), 다 불러올 때까지 세션 확인과 같은 로딩 화면, 실패하면 기본 글꼴
  - **실제 경로**: `assets/fonts/SUIT-{Medium,Bold}.ttf` (sun-typeface/SUIT v2.0.5, 파일당 약 590KB, 고치지 않은 원본) + 라이선스 `assets/fonts/OFL.txt` (OFL 1.1 — 앱에 넣어 배포 가능, 라이선스 글 같이 두기) · `src/theme/fonts.ts` · `app/_layout.tsx`
  - **굵기는 fontWeight 가 아니라 fontFamily** (`SUIT-Bold`). 다른 굵기가 필요하면 파일 + `FONT_SOURCES` + `gen-tokens.js FONT_FILES`
  - **다시 빌드 필요 없음**: expo-font 네이티브는 expo 안에 이미 있음 (12/29 개발 빌드 그대로 에뮬레이터에서 SUIT 확인). `expo install` 이 `app.json` 에 넣은 플러그인은 뺌 (빌드 때 글꼴을 박는 방식일 때만 필요). release 빌드에서도 확인 (12/31)
- [x] **T3** (12/31) 개발용 갤러리 `/dev/gallery` (`__DEV__`에서만) — 탭 4개: 부품(지금 `wire.tsx` 부품 전부·상태별) / 색 / 글자 / 간격·그림자. 화면 `src/features/dev/GalleryScreen.tsx`. 여는 법: `adb shell am start -a android.intent.action.VIEW -d "drunkengenz://dev/gallery"`
- [x] **T3b** (12/31) 색·크기 직접 쓰기 lint `local/no-hardcoded-style` (`eslint-rules.js`, 테스트 `eslint-rules.test.js`) — 지금은 warn, 파일마다 한 줄(색 N개·크기 N개). 대상 `app`·`src/features`·`src/ui` 의 tsx. 처음 44개 파일. 와이어프레임을 다 바꾸면 error 로
- [x] **T0** (12/31) `docs/CLAUDE_DESIGN.md` 초안 · `docs/design/FIGMA_구조.md`(화면)·`부품_대조.md`(부품) 앱 쪽 칸 · 명금님 질문 M-07~M-11
- [x] **T3c** (12/31) 피그마 구조 파악 (MCP 10회) → `docs/design/FIGMA_구조.md`(시안 2·기획 와이어만 20·없음 16, 주석 요약 5.2, 앱과 다른 곳 5.3)·`부품_대조.md`(45종). 명금님 질문 M-12~M-16. 원본 응답은 `docs/design/figma-raw/`(git 밖)에 저장하고 다시 씀
- [ ] **T4~** 부품 (CLAUDE_DESIGN 4장 순서, 부품 1~2개 = Task 1개): Button · Icon · Chip · Card · Header · TabBar · BottomSheet · BlockTag · LockedCard · Check · `<Unavailable />` · 빈 상태 · 로딩
  - 진행 (12/31~, `src/components/`, 표는 `design/부품_대조.md` 5장, 확인 `drunkengenz://dev/gallery?part=…`): [x] 아이콘 바탕(SVG→PNG, `npm run icons:gen`) · [x] 버튼 · [x] 칩 · [x] 입력칸 · [x] 체크·라디오·토글 · [x] 배지·카드 · [x] 헤더·탭바 · [x] 블록 카드 · [x] 시트·확인 창·메뉴 · [x] 토스트 · [x] 빈 상태·에러·로딩·`<Unavailable />` · [x] 아이콘 24종 비교 → **부품 끝. 화면에 넣는 것은 하영 OK 뒤** (BlockTag·LockedCard 는 피그마 원본이 없어 화면 교체 때)
- [x] **T5** (12/31) 화면의 옛 부품 → 새 부품 (view 만, 로직 훅 그대로). ①기록 ②보관소 리스트·상세·공개·내보내기 ③질문·탐색·찾아보기·활동 ④카드·Q&A·신고 ⑤분석 ⑥알림·설정·프로필·로그인·온보딩. 하드코딩 경고 44 → 5 (표는 `design/부품_대조.md` 3장)
  - 뼈대였던 시작·프로필 만들기·이 경험의 질문·기록 이어쓰기는 진짜 화면이 됨. 남은 뼈대: 남의 프로필(서버 대기)·`/explore?mode=cards`
  - 같이 고친 것: 안드로이드에서 키보드가 입력칸을 가림 → `Screen` 이 키보드만큼 줄어듦 · 보관소에서 탭을 바꾸면 스크롤이 남아 비어 보임
  - 남음: 홈·보관소 블록(M-14 답 뒤) · 아이폰 확인(Xcode 필요) · 탭바를 새 `TabBar` 로. lint 는 12/31 error 로 올림 (예외 5개)

각 부품 완료 기준: 갤러리에 모든 상태 · 긴 텍스트/빈 값으로도 안 깨짐 · 토큰만 사용 · CLAUDE_DESIGN 4장 ✅

---

## P4. 화면 — stub을 진짜 화면으로

**목표:** 디자인된 화면이 실제 데이터로 동작한다. **화면 1개 = Milestone 1개.** 디자인 없는 화면은 stub 유지 (CLAUDE.md 13장).

권장 순서 (사용자 핵심 흐름 순, 디자인이 온 것부터):
1. **M4-1 HOME-01 홈** (기본 · 분석 잠김/해제 · 미뤄둔 경험 · 알림 진입) — 3D 자리는 박스
2. **M4-2 ARC 보관소** (블록/리스트 · 담은 질문 · 내 분석) ⛔ D-09
3. **M4-3 REC 기록 7단계 + 저장 완료 + 정리 확인**
4. **M4-4 이후** 질문 상세 → 카드 상세 → 탐색 → 공개 → 분석 → 프로필 → 알림 …

### 화면 하나를 만드는 레시피 (모든 M4-x 공통, 단계 = Task)
| 단계 | 할 일 | 결과물 |
|---|---|---|
| ① 읽기 | 해당 화면 프레임들 + 주석, CLAUDE_DESIGN 5장, ROUTING 4장 그 줄 | 상태 목록, 질문 목록 |
| ② 계획 | 상태 목록(로딩/빈/에러 포함), 쓰는 훅(이미 P2에 있음), 재사용 부품, 부족한 부품을 **코드 전에 하영에게 보여줌** | 짧은 계획 (승인 후 진행) |
| ③ 정적 레이아웃 | stub을 지우고 기본 상태 하나 | 화면이 보임 |
| ④ 상태 분기 | 나머지 상태들 | 모든 상태 전환 가능 |
| ⑤ 인터랙션 | 탭·시트·이동·애니메이션 | 시안 흐름대로 동작 |
| ⑥ 예외 | 긴 텍스트, 데이터 0개/많을 때, 작은 화면, 에러 코드 | 안 깨짐 |
| ⑦ 기록 | CLAUDE_DESIGN 5장 ✅, 새 질문 8장 | 문서 최신 |

> ②에서 부족한 부품이 나오면 화면 작업을 멈추고 P3 방식으로 부품부터.

---

## P5. 3D

**목표:** "무엇을 그리나(렌더링)"와 "어디에 놓나(레이아웃)"를 분리해서 홈과 보관소가 같은 재료를 쓴다. 기준: `블록탑_구현명세_SPEC.md`

- [x] **T1** (12/28 3D 세션 feat/3d-lab 합침) 3D 프로토타입 코드 가져오기(있으면) → `src/three/`. 3D import는 `src/three/r3f`에서만
- [x] **T2** (3D 세션, `src/three/towerMeshes.ts`·`gestures.ts`·`motion.ts`) 공통 재료 추출: 블록 메시·재질, 회전 제스처, 선택 애니메이션 → `src/three/blocks/`
- [x] **T3** (3D 세션, `src/three/layouts`) 레이아웃 인터페이스 `(blocks) => 위치·회전 배열`. `TowerLayout`(보관소: 쌓기)
- [ ] **T4** `HomeLayout`(홈: 흩어놓기) + 블록 탭 → 가운데로 → `/experience/[id]`
- [ ] **T5** 안 보이는 탭의 캔버스 `frameloop` 정지 (SPEC T4)

---

## P6. 품질

- [ ] **T1** 실기기 성능표 (SPEC T8): 기준 기기, 경험 8/32/128개, fps
- [ ] **T2** 모션 줄이기 대응 (SPEC T3)
- [ ] **T3** 접근성: 터치 영역 44pt, 스크린리더 라벨
- [x] **T4** (12/29) 엣지 케이스 순회: 오프라인, 긴 텍스트, 경험 0개, 세션 만료, 딥링크 전체 → `docs/spec/P6_점검.md`. 고친 것: 오프라인 앱 시작 → 온보딩(profileUnknown 상태로), Supabase 연결 실패 → NETWORK, 다시 시도 없던 4곳, 시간 초과 재시도 안 함(에러까지 40초 → 3~5초), 딥링크 표 전체·라우트 파일 테스트. 남은 것은 문서 6장

---

## 2.9 화면 작업 원칙 (12/27 하영 결정)

- **로직·데이터·상태는 지금, 배치·모양은 P3 디자인 뒤.** 지은님 프로토타입을 따라 만든 레이아웃(`src/ui/wire.tsx` 와이어프레임)은 디자인 때 갈아엎는다
- 그래서 화면 하나 = **로직 훅(controller) + 보이는 부분(view)** 으로 나눈다. 훅은 데이터·검사·상태·버튼 켜짐·이동만, view 는 훅이 준 값을 그리기만. 디자인이 오면 view 만 바꾼다
- 검사·계산은 순수 함수(`fields.ts`, `state.ts`, `format.ts`)로 두고 테스트한다

- [x] **초기 화면 로직·모양 분리** (12/29, 2.9 원칙) 기록 단계 `screens/RecordStubs.tsx` → 로직 `useRecordStep`·`useRecordEntry` + 순수 `record/step.ts` (테스트 `step.test`) + view `RecordStepScreen`·`RecordEntryScreen` / 탐색 `ExploreScreen` 안 로직 → `explore/useExplore.ts` (`useQuestionsExplore`·`useExperienceQuestionsView`·`useQuestionCard`·`useSavedSheet`). 동작 그대로 — mock 웹: 기록 1→2→3단계·저장 검사 수, 탐색 담기·실행 취소. `StepFields.tsx` 는 단계별 입력 부품(입력 상태만)이라 그대로

- [x] **베타 APK 시험 빌드** (12/29, EAS 없이 로컬, 배포 안 함) `bash scripts/with-jdk17.sh bash -c "cd android && ./gradlew assembleRelease"` → BUILD SUCCESSFUL 16분 45초, `app-release.apk` 97MB
  - 서명: Expo 기본 = `android/app/debug.keystore`(개발용 임시 키). `android/` 전체가 git 밖, `.gitignore` 에 `*.keystore` 추가
  - 번들에 들어가는 값: `.env.local` 의 `EXPO_PUBLIC_*` 가 빌드 때 박힘 — Supabase URL·anon 키·서버 주소·`DEV_SESSION`(공개해도 되는 값). 테스트 계정(_2 포함)은 `__DEV__` 로 지워져 **없음** — gradle release 번들 직접 검사 + `npm run check:secrets` 통과. `service_role` 없음. Hermes 바이트코드
  - 에뮬레이터 설치: 켜짐 · 저장된 세션으로 real 홈 · `/dev/*` 는 Unmatched Route(막힘) · ❌ **보관소 탭에서 앱 전체가 꺼짐** — `IllegalStateException: Didn't find a correct constructor for class e11` (= `expo.modules.gl.GLView`, mapping.txt). SDK 58 템플릿이 release 에서 R8(`android.enableMinifyInReleaseBuilds=true`)을 켜는데 expo-gl 에 생성자 keep 규칙이 없어 이름이 바뀐 GLView 를 못 만듦. 네이티브 크래시라 JS 에러 경계(lazyBlockView)가 못 잡음. 개발 빌드는 R8 을 안 써서 안 터짐
  - **12/29 고침 (하영 OK)**: `app.json` plugins 에 `expo-build-properties` (`npx expo install`, ~58.0.12) `android.extraProguardRules: "-keep class expo.modules.gl.** { *; }"` → prebuild 가 `android/app/proguard-rules.pro` 에 붙임. **왜**: SDK 58 템플릿은 release 에서 R8 을 켜는데, expo-modules-core 공통 규칙은 `ExpoView` 를 상속한 화면 부품 생성자만 지킴 → `GLView` 는 `TextureView` 상속이라 빠짐 (JSON 은 주석이 안 돼 여기에 적음)
  - **다른 네이티브 모듈 점검 (12/29)**: 우리 모듈 중 네이티브 화면 부품이 있는 건 expo-gl 하나 (`View(GLView::class)`). expo-print·expo-sharing·expo-device·expo-file-system 은 화면 부품·리플렉션 없음, expo-notifications 는 자체 consumer 규칙 있음, r3f native 는 JS 만 (expo-gl·expo-asset·expo-file-system 위). react-native-screens 자체 규칙 있음. 공식 문서·이슈에 expo-gl 전용 규칙은 없음 → 추가 규칙 없음
  - **release 다시 빌드 (12/29, 44분 30초) → 에뮬레이터 release 한 바퀴 통과** (쓰기 없음): 홈 · 보관소 3D 탑·리스트 · 경험 상세 · 질문(관련 경험) · 탐색 · 카드 · 찾아보기 · 활동 페이지 · 분석 · 알림함 · 프로필 · 설정 · 알림 설정 · 내보내기 PDF → 공유 창. 처음부터 끝까지 같은 프로세스, logcat FATAL 0, mapping 에서 `GLView` 이름 유지. 끝나고 개발 앱 다시 설치. (덤: 알림함에 서버가 보낸 실제 리마인드 '「카테캠」 이번 주 기록을 남겨볼까요?'가 와 있음 — 하영 ① 설정이 동작)
  - 예전 메모: 고치는 길 (하영 결정 대기): app.json 에 `expo-build-properties` 플러그인 `android.extraProguardRules: "-keep class expo.modules.gl.** { *; }"` (또는 release 축소 끄기). `android/` 는 prebuild 때 다시 만들어져 거기만 고치면 사라짐. 확인 뒤 개발 빌드 APK 다시 설치해 되돌림

- [ ] **고정: release 한 바퀴** — 네이티브 패키지를 넣거나 SDK 를 올린 뒤엔 개발 빌드만 보지 말고 release(명령은 `HANDOFF.md` 4장, R8 켜짐)로: 홈 · 보관소(3D 탑·리스트) · 경험 상세 · 질문 · 탐색·관련 경험·카드 · 찾아보기·활동 페이지 · 분석 · 알림함 · 프로필 · 설정 · 내보내기(PDF·공유 창). 죽으면 logcat + `android/app/build/outputs/mapping/release/mapping.txt` 로 클래스 찾기. 끝나면 개발 앱(`app-debug.apk`) 다시 설치 — prebuild 를 다시 돌렸으면 apk 가 지워져 있으니 `npm run android:build -- --no-bundler` (약 5분)로 다시 만들며 설치 (12/29 GLView 크래시에서 배움)

## 3. 현재 위치

| 항목 | 값 |
|---|---|
| 지금 Phase | **P2 끝** (12/31). 서버가 있는 영역은 전부 real (남의 프로필·정리 확인·흐름 요약만 소윤 서버 대기로 mock). **P3 진행 중**: 토큰·글꼴·갤러리·lint·문서 초안 끝 (12/31) |
| 다음 Task | 01/02 기획 결정(`결정_0102.md`) 중 앱만으로 되는 것 끝. 회차 저장·회차 공개·유형 '기타'·공식 페이지 링크·기본 공개 범위는 `팀_질문.md` '01/02 결정 → DB·서버 요청' 답 뒤. 홈·보관소 시안 적용은 M-14 답 뒤. 하영 수동 확인 `마지막_확인.md`, 팀 답 `팀_질문.md`, 2차-b 푸시는 계정 명의 뒤 |
| 막고 있는 것 | 남의 프로필 `GET /profiles/{id}`·`/summarize`·`/flow-summary` (소윤 미구현) · VAL-01 reach (기획·서버) · **회차 기록 real 저장 막힘**(B-14, DB 대기 — `LOG_SAVE_READY`) · 명세_차이 B-03·B-12·B-17·B-19 답, B-05·14·15·22~26 은 DB·서버 · 서버는 재현 맥 + ngrok(꺼지면 NETWORK), 배포 위치 #43 |
| 대기 중인 결정 | ROUTING R-3·R-4·R-5·R-8·R-9·R-10(패키지 이름) (R-1·R-2·R-7 확정 12/19) |
| 대기 중인 디자이너 답 | CLAUDE_DESIGN D-02~D-07, D-09, D-11 |
| 대기 중인 기획/서버 답 | D-08, D-10, ROUTING 8장 |

> Claude Code: Task를 끝낼 때마다 이 표를 갱신한다.

---

## 4. 변경 이력
| 날짜 | 변경 |
|---|---|
| 2027-01-02 | v2.0.92: **팀 테스트 빌드** — `android:release:team`(정책 주소 검사만 건너뜀, 시작 화면·설정에 날짜·커밋 표시), 아이폰용 `start:team`(Expo Go 터널, 하영 계정 자동 로그인·테스트 계정 노출 막음)·`start:team:check`. 배포용 `android:release` 는 그대로 + 팀 표시가 남아 있으면 멈춤. **남음**: #62 머지·`db/013` 적용 뒤 닉네임 검사(띄어쓰기·대문자) 맞추고 팀 APK 다시 |
| 2027-01-02 | v2.0.91: `팀_테스트.md` 추가 (팀원이 APK 로 같이 써보기). 앱이 부르는 주소 34개가 지금 켜진 서버에 모두 있음 확인, 가입은 확인 메일 없이 됨 |
| 2027-01-02 | v2.0.90: **기획 23장 — 도움이 됐어요 = 담기 (POL-36)**: 답변 👍 와 이름 나누기, 카드 담기·이유 시트·취소 확인(EXP-02·QA-03a), 도움이 된 경험(ARC-03), 닿은 곳(VAL-01·01a·EXP-02a), 분석 문장을 프로필에 넣기(POL-37). 서버가 없는 것은 real '준비 중' — 새 요청 R-08~10·S-12, 질문 J-24·25, B-34·35. J-04 해결. **남음**: 새 피그마 파일 권한이 오면 view 만 맞추기 |
| 2027-01-02 | v2.0.89: 프로필·편집을 시안 순서로 (PRF-01·02, 피그마 저장본) — 자물쇠 줄, Q&A 기록 공개 스위치, 설정 바로가기, 노란 안내. 보이는 글자 '보관소' → '내 경험' |
| 2027-01-02 | v2.0.88: **마이페이지 시안 적용** — 설정은 메뉴만, 계정(SET-01)·탈퇴 확인(SET-01a)·공개 기본값(SET-02) 화면, 알림 설정(NOTI-02)·리마인드 시트(NOTI-02a), 프로필에 내 분석·질문과 답변·한 문장 고르기(PRF-01·02), 닉네임 비교 기준. 확정표 26.1 반영, 새 요청 S-10·S-11·J-20~23·B-31~33 |
| 2027-01-02 | v2.0.87: 배포 빌드를 한 명령으로 `npm run android:release` (`check:release` → `assembleRelease`). EAS 로 바꿀 때 같은 검사를 훅에 |
| 2027-01-02 | v2.0.86: 배포 직전 검사 `npm run check:release` (정책 주소 3개가 비면 실패, PR CI 에는 없음). **앱은 여기서 팀 답 대기** — 답이 오면 `팀_질문.md` 해당 줄부터 |
| 2027-01-02 | v2.0.85: 플레이 정책 대비 앱 쪽 — 정책 링크 한 곳(`constants/links.ts`, 빈 값이면 숨김), 가입 [필수] 동의, 설정 → 계정 삭제(웹 페이지, `repos.account`), 경험·작성자·AI 질문 신고 화면(real 은 '준비 중'). 서버 요청 B-27~30. 남은 일 69개·🔴 29개(탈퇴를 비공개 테스트 전으로) |
| 2027-01-02 | v2.0.84: `출시_일정.md` 초안 — 5단계, 가장 빠르면 2/6 정식 출시 신청. 배포 번들 검사에 개발용 글자 추가(control 은 안드로이드로) |
| 2027-01-02 | v2.0.83: 출시 준비 (c) 5개 끝 — 배포 빌드 무조건 진짜 로그인(mock·가짜 세션은 번들에서 빠짐, CI 검사), 뼈대 화면·`/_sitemap` 막기, 개발용 글자·내부 에러 코드 숨기기, 앱 전체 에러 화면, 비밀번호 찾기(real 은 R-07 뒤). release 한 바퀴 통과. 남은 일 64개·🔴 24개, 베타 최소 2주(T-09) |
| 2027-01-02 | v2.0.82: `출시_준비도.md` 새로 — 디자인 말고 남은 일 69개, 🔴 29개. 앱 자동 검사(CI) 추가, PR #38 리뷰 요청 |
| 2027-01-02 | v2.0.81: 기본 공개 범위 체크를 기기에 임시 저장(B-24), 결정표 1·10·11-1 채움, 팀 질문·루트 CLAUDE.md 갱신 |
| 2027-01-02 | v2.0.80: 기획 결정 반영 — 더 적어보기 답, 상황 필수·저장 버튼 6단계부터, 연락처 경고 '그대로 공개', 탑 20개, 저장 완료 공개 범위 / 회차 새 규칙은 화면·검사만(real 저장 막음), 유형 '기타' 숨김 |
| 2026-12-31 | v2.0.79: 하드코딩 lint error (예외 5개), 진짜 데이터·비행기 모드·release 한 바퀴(글꼴·아이콘·3D·PDF 통과), 오프라인 에러 50초 → 5초 (재시도 겹침), 아이폰은 Expo Go 로 확인 |
| 2026-12-31 | v2.0.78: P3-T5 화면을 새 부품으로 (영역 6개, 하드코딩 경고 44 → 5), 옛 부품은 홈만 |
| 2026-12-31 | v2.0.77: P3 T4 — 공통 부품·아이콘(`src/components/`), 갤러리 '새 부품' 탭, 피그마 대조 표 |
| 2026-12-31 | v2.0.76: P3 T3c — 피그마 구조 파악(화면·부품 대조, 주석 요약), 명금님 질문 M-12~M-16 |
| 2026-12-31 | v2.0.75: P3 T0~T3b — 토큰 생성·SUIT 글꼴·갤러리·lint·CLAUDE_DESIGN 초안·화면/부품 표·명금님 질문 5개 |
| 2026-12-31 | v2.0.74: `docs/HANDOFF.md` (P3 새 세션용 인수인계), 현재 위치 P2 끝 |
| 2026-12-29 | v2.0.73: expo-gl R8 keep 규칙(expo-build-properties), 다른 모듈 점검, release 한 바퀴 고정 항목 |
| 2026-12-29 | v2.0.72: 베타 APK 시험 빌드 — 빌드·서명·비밀 값 통과, release 에서 GLView R8 크래시 발견 |
| 2026-12-29 | v2.0.71: 기록 단계·탐색 로직·모양 분리 |
| 2026-12-29 | v2.0.70: P6-T4 예외 점검 (오프라인·긴 글·0개·세션·딥링크) |
| 2026-12-29 | v2.0.69: 마지막_확인.md, 개발용 계정 1 ↔ 2 |
| 2026-12-29 | v2.0.68: Q&A Q6 신고·차단·글 삭제 안내, Q&A 1차 끝 |
| 2026-12-29 | v2.0.67: Q&A Q5 도움이 된 이유 |
| 2026-12-29 | v2.0.66: Q&A Q4 작성자 보기·답변 쓰기 |
| 2026-12-29 | v2.0.65: Q&A Q3 질문 남기기·수정 |
| 2026-12-29 | v2.0.64: Q&A Q2 카드 Q&A 목록, B-21 |
| 2026-12-29 | v2.0.63: Q&A Q1 데이터 층 real |
| 2026-12-29 | v2.0.62: Q&A Q0 (대조표·B-19·20·ROUTING v0.3.20), Q1~Q6 계획 |
| 2026-12-29 | v2.0.61: 프로필 비운 칸 null 확인 + 값 없으면 공개도 꺼짐 |
| 2026-12-29 | v2.0.60: 내보내기 공개용 분석 문장 (DB 직접, 💰 없음), 하영 ①~④ 읽기 확인 |
| 2026-12-29 | v2.0.59: 2차-a 빌드 — 폰 3D(지연 로딩·리스트 자동 전환·HUD), metro three 한 벌, EXP-DT 내보내기 PDF·텍스트 |
| 2026-12-29 | v2.0.58: 내 경험 가볍게 전부 (탑·알림 설정 20개 제한 해결) |
| 2026-12-29 | v2.0.57: 알림 helpful·activity_new 목적지 |
| 2026-12-29 | v2.0.56: N8 더 적어보기 답·홈 더 적어보기·보관소 담은 활동, 1차 끝 |
| 2026-12-29 | v2.0.55: N7 설정·로그아웃 때 push_device 지우기 |
| 2026-12-29 | v2.0.54: N6 홈 |
| 2026-12-29 | v2.0.53: N5 내 프로필·편집 |
| 2026-12-29 | v2.0.52: N4 알림함 |
| 2026-12-29 | v2.0.51: N3 알림 설정, moderation 채널 |
| 2026-12-29 | v2.0.50: N2 알림 권한 + 리마인드 (REC-07a-④·09-④) |
| 2026-12-29 | v2.0.49: 체크박스를 실제 상태로 맞춤(T5b·T5c·T5 서버·T6b·T6c·T7·T8·P5 T1~T3), T10 을 1차 N1~N8 로 나눔, 2차 빌드 묶음, 현재 위치 갱신 |
| 2026-12-28 | v2.0.48: 401 갱신 후 재시도, ACT-01 /activity/[id] real |
| 2026-12-28 | v2.0.47: EXP 점검표, 반응 칩 명세 2개, EXP-03 찾아보기 real |
| 2026-12-28 | v2.0.46: 해봤어요 답 done_answer (B-08), 홈 분석 카드(DB 만)·보관소 '내 분석' 링크 |
| 2026-12-28 | v2.0.45: main(#50~#58) 합침·타입 다시 뽑음, T9 분석 real (패턴·근거·응답 4개·선택 기준 문장·다시 분석) |
| 2026-12-28 | v2.0.44: "폰 3D (expo-gl)" Task 계획, 탑 전용 조회 메모 |
| 2026-12-28 | v2.0.43: feat/3d-lab 합침, ARC-01 3D 블록 탑(웹만, `?view=block|list`)·⋯ 카드 밖으로 |
| 2026-12-28 | v2.0.42: REC-08 기록 확인·REC-09 진행 중 상세·REC-09a 회차 기록 추가 |
| 2026-12-28 | v2.0.41: ARC-01·02 내 경험·담은 질문·경험 상세·⋯ 메뉴(삭제 포함), 수정 모드 저장 버튼 모든 단계 |
| 2026-12-28 | v2.0.40: 직접 입력 2~12자·연락처 검사 real, 회의 뒤 1순위 후보(알림 권한 + 리마인드) 메모 |
| 2026-12-28 | v2.0.39: 시간 제한(T1-c), main #44~#49 merge·CardQa 새 모양·손 타입 9개 교체 |
| 2026-12-27 | v2.0.38: T5a-4 저장 완료 화면·뒤로가기, 빠진 칸으로 가기 (ROUTING v0.3.14) |
| 2026-12-27 | v2.0.37: A 이메일 로그인·가입, 관련 경험 60초 타임아웃 |
| 2026-12-27 | v2.0.36: T7b 관련 경험·카드 real·💰 카운터·B-08 나누기, T8 공개 흐름 real, /related 서버 규칙 메모 |
| 2026-12-27 | v2.0.35: 카드 상세 `?fromQuestion=` (ROUTING v0.3.13), 2.9 화면 작업 원칙(로직·모양 분리), B-08 소윤에게 답 칸 요청 |
| 2026-12-27 | v2.0.34: T7a 탐색 프로토타입 모양 (EXP-01·01a~e·02), 명세_차이 B-07~09 |
| 2026-12-27 | v2.0.33: T5a-3 기록 화면을 지은님 프로토타입 REC-01~07 모양으로, 명세_차이 B-06 |
| 2026-12-27 | v2.0.32: P2-T6a 질문 목록·상태·다시 시도·다시 만들기 (T6 을 a·b·c 로), 소윤 #44~#46 머지 후 할 일 메모 |
| 2026-12-27 | v2.0.31: main 머지(#41·#42), 서버 연결(ngrok 헤더 늘, `/team` 경로, 서버 확인 버튼 — 웹 CORS 막힘), Supabase 타입 재생성, #44 메모, 명세_차이 B-01·B-02 완료·B-05 |
| 2026-12-27 | v2.0.30: T5a-2 칩 목록(지은님 기획), real 저장 확인(경험 1개, 질문 4개가 서버에서 생김) |
| 2026-12-27 | v2.0.29: T5 를 T5a(저장·수정)·T5b(삭제)·T5c(회차 기록)·서버 쪽으로 나눔, T5a 완료, 명세_차이 B-03 |
| 2026-12-27 | v2.0.28: 새로 켤 때 주소 잃던 문제 고침 (세션 loading 동안 가드 안 정함, 로그아웃 때 링크 기억), ROUTING v0.3.9 |
| 2026-12-27 | v2.0.27: P2-T4 보관소 완료 (읽기만, 내 것만 eq, cursor 글자 그대로), real 새로 켤 때 주소 잃는 문제 발견 |
| 2026-12-27 | v2.0.26: 머리말 날짜, 변경 이력 순서 정리(최신이 위), T3b real 저장 확인 |
| 2026-12-27 | v2.0.25: main(#40) merge, T3b 닉네임 2~10자·중복 금지(23505 제약 이름으로 나눔), 명세_차이 B-01·B-02 |
| 2026-12-26 | v2.0.24: P2-T3b 온보딩 프로필 만들기 (앱이 profile insert), T6 에 batch 없는 상태 메모 |
| 2026-12-26 | v2.0.23: P2-T3 완료 (진짜 로그인 `DEV_SESSION=real`, 로그아웃 버튼, check:secrets). 하영 계정 profile 없음·경험 0개 |
| 2026-12-26 | v2.0.22: P2-T2 완료 (Supabase 클라이언트, `DEV_SESSION=real` 해석) |
| 2026-12-26 | v2.0.21: P2-T1 완료 (Supabase 절반: 자동 생성 타입, `MyExperience`·`MyProfile`, `dbMappers.ts`) |
| 2026-12-26 | v2.0.20: 명세와 다른 점은 `mobile/docs/명세_차이.md`(B-xx) 에, 진짜 로그인은 `EXPO_PUBLIC_DEV_SESSION=real` (ROUTING v0.3.7), Supabase CLI 는 gen types 만 (루트 CLAUDE.md) |
| 2026-12-26 | v2.0.19: 안드로이드 `default`(기타) 채널 — 서버가 모르는 type 에 싣는 channelId (PR #40), ROUTING v0.3.6 |
| 2026-12-26 | v2.0.18: main(#39) merge — 검색 타입 app-types 로, 서버 400 입력 검사 `fields` → `field` |
| 2026-12-22 | v2.0.17: P2-T2c stub 에 mock 응답 (카드 목록·상세, 관련 경험, 분석, 공개) |
| 2026-12-22 | v2.0.16: P2-T2b TanStack Query 기반 (기본값·키·무효화·영역별 훅) |
| 2026-12-22 | v2.0.15: P2-T11 완료 (저장소 인터페이스 + mock, 서버 미구현 7개 포함), pickEnum 경고 |
| 2026-12-22 | v2.0.14: P2-T1 서버 절반 (`src/models/`, `src/api/mappers.ts`, `manual-types.ts`, fixtures), 실제 경로 기록 |
| 2026-12-22 | v2.0.13: P2-T2 서버 쪽 (AppError·에러 코드·openapi-fetch 클라이언트) |
| 2026-12-22 | v2.0.12: P0 점검 목록 12/22 상태로 (타입 위치 루트 `app-types/` 확정, T1~T4 는 초대+계정만, 서버 주소는 T5 부터), P2-T1 문구 |
| 2026-12-22 | v2.0.11: P2-T12 iOS 개발 빌드 추가 (Xcode·시뮬레이터·무료 계정 실기기, 원격 푸시는 유료 계정) |
| 2026-12-22 | v2.0.10: P1-T7b 완료 (안드로이드 개발 빌드: 스킴·꺼진 앱 알림·채널 6개), P1 완료. 재현 채널 안내 |
| 2026-12-20 | v2.0.9: P1-T7a 완료 (딥링크·리다이렉트·로컬 알림·가짜 알림), check 에 테스트 |
| 2026-12-20 | v2.0.8: P1-T6 완료 (draft 스토어, 닫기 확인, 저장 후 모달 닫기) |
| 2026-12-20 | v2.0.7: T7 을 T7a(Expo Go·웹)·T7b(개발 빌드)로 분할, "쓰다 만 기록" 로컬 알림을 T7a 로, 원격 푸시를 P2-T10b 로, P0 에 P2 시작 전 점검 목록 |
| 2026-12-20 | v2.0.6: P1-T5 완료 (라우트 38개, F1~F7 웹 확인) |
| 2026-12-20 | v2.0.5: P1-T4 완료 (ScreenStub, screens.ts 38행) |
| 2026-12-20 | v2.0.4: P1-T3 완료 (탭 4개, 글자 라벨만) |
| 2026-12-20 | v2.0.3: P1-T2 완료 (가드 3개, 가짜 세션 값 셋) |
| 2026-12-20 | v2.0.2: P1-T1 완료 (SDK 58, `mobile/app/`) |
| 2026-12-20 | v2.0.1: P0 완료 체크 (CLAUDE_DESIGN 은 P3 전에 따로 커밋), 현재 위치 P1 |
| 2026-12-19 | **v2.0**: 앱 새로 시작 전제로 재구성. 순서 = 문서 → 뼈대(stub) → 데이터+실제 연결 → 토큰·부품 → 화면 → 3D → 품질. 서버 미구현 7개 mock, 커밋 규칙을 루트 CLAUDE.md에 맞춤 |
| 2026-12-19 | v1.1: P0-T0 현황 파악 추가, RULES.md 연결, P2 타입 생성 방식 변경, M2-4 walking skeleton 추가 |
| 2026-12-01 | 로드맵 v1 작성 (P0~P7) |
