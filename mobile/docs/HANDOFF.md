# HANDOFF — 새 세션이 처음 읽을 것

> 위치: `mobile/docs/HANDOFF.md` · 작성 2026-12-31 (P2 끝 → P3 디자인 시작 직전) · 브랜치 `feat/app-setup`
> 이 문서는 요약이다. 자세한 건 아래 "읽을 순서"의 문서가 진실. 내용이 어긋나면 ROADMAP·ROUTING 을 믿는다

---

## 1. 지금 상태 한 장

- **Phase**: P3 (12/31) — 토큰·부품 끝, 화면도 새 부품으로 바꿈. 남은 옛 모양은 홈과 보관소 블록(M-14 답 대기). 다음은 시안 적용(P4)
- **디자인 사전 작업**: 끝 (12/31) — 토큰(`npm run tokens:gen`)·SUIT 글꼴·`/dev/gallery`·lint·`docs/CLAUDE_DESIGN.md`·`docs/design/`. 피그마 구조 파악(P3-T3c)도 끝. 다음은 부품(P3-T4, 버튼부터) — **하영 OK 뒤**. 피그마 MCP 는 Works 팀 Dev 좌석(공식 문서상 하루 200회), 받은 응답은 `docs/design/figma-raw/`(로컬)에서 먼저 찾기
- **테스트**: `npm run check` 통과, 47 suites · 363 tests (12/29)
- **마지막 커밋**: 이 문서 커밋 (직전 `e5df2ac` release 한 바퀴 메모)

### real / mock (`src/api/index.ts` 한 곳에서 고름)
| 상태 | 무엇 |
|---|---|
| **real** (`EXPO_PUBLIC_DEV_SESSION=real`) | 홈 · 내 프로필 · 알림함 · 알림 설정/리마인드 · 보관소 · 회차 기록 · 내 질문 · 질문(생성 💰) · 카드/관련 경험(💰)/반응/찾아보기 · 분석(💰) · 공개 미리보기·확정 · 공식 활동 검색 · 연락처 검사 · **Q&A 전부**(질문·답변·궁금해요·도움 이유) · 신고 |
| **mock 만** | 남의 프로필 `GET /profiles/{id}`, 정리 확인 `/summarize`, 흐름 요약 `/flow-summary` — 소윤 서버 미구현 (`TODO(소윤)`) · 카드 담기·이유·닿은 곳 `repos.cardHelp` — real 은 반응만 (R-08·S-12) |
| 가짜 세션 | `DEV_SESSION` 이 real 이 아니면 전부 mock. 에러 흉내 id 는 `src/api/mock/config.ts` `MOCK_SPECIAL_ID` |

### 막힌 것
- **팀원이 같이 써보기**: 순서·안 되는 것·제보 방법은 `팀_테스트.md`
- 서버가 **재현 맥 + ngrok** — 꺼지면 앱이 NETWORK (상시 배포 #43, 팀_질문 T-02)
- **원격 푸시 (2차-b)**: Expo·Firebase 계정 명의 정해야 함 → `eas login`·FCM 키·EAS projectId. **하영 계정 단계라 그때 멈춤**. 지금은 로컬 리마인드 + 알림함만
- **디자인**: 토큰·시안 일정 (명금, 팀_질문 M-01)
- 기획 답: 명세_차이 B-03·B-05~07·B-09~21 일부, ROUTING R-3~R-10

---

## 2. 작업 규칙 (전부 그대로 유효)

### 커밋·push
- **Task 1개 = 커밋 1개**. 커밋·주석은 한국어, 변수명은 영어. 명세 번호 붙이기 (`feat(REC-04): …`)
- 커밋 끝: `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`
- 하영이 말하면 push. **force push 절대 금지**. PR 은 하영이 말할 때만
- 커밋 전 `npm run check` (tsc + lint + jest) — 출력의 "Suites" 실패도 확인
- Task 끝날 때마다 ROADMAP 체크·3장 현재 위치·변경 이력 갱신, 짧게 보고하고 계속

### 비밀값
- `.env.local` 값은 **절대 출력하지 않는다** (읽기 스크립트도 값을 찍지 않게). 커밋 금지
- `EXPO_PUBLIC_*` 는 앱 번들에 박힌다 → 테스트 계정(`DEV_LOGIN_*`, `_2` 포함)은 `__DEV__` 일 때만 읽게. 웹 export·release 빌드에 들어가면 안 됨. 앱 키는 **anon 만**, `service_role` 금지
- 커밋 전·빌드 뒤 `npm run check:secrets`. 서명 키(`*.keystore`)는 레포에 두지 않음
- **비밀번호는 대신 입력하지 않는다** — 그 단계가 오면 멈추고 하영에게 넘김

### 팀 DB
- **Supabase CLI 는 `supabase gen types` 만** (`npm run gen:types:supabase`). `db push`·`migration`·`db reset`·`link` 등 **절대 실행 금지**. 팀 DB 에 쓰는 스크립트도 만들지 않음. 읽기 확인(SELECT)은 OK
- **클코가 에뮬레이터에서 눌러도 되는 것**: 하영 계정의 알림 설정, 리마인드 설정, 알림 읽음 처리 → 확인 뒤 **원래 값으로 되돌리고 되돌렸다고 보고**
- **하영이 누르는 것**: 프로필 수정 · 남이 보는 것(공개·반응·Q&A·궁금해요·도움 이유) · 💰 버튼 · 삭제 · 신고 real. → `마지막_확인.md` 에 줄을 더하고, 하영이 누르면 클코는 **읽기로만** 확인

### 💰 규칙
- 서버가 Claude 를 부르는 것(질문 생성·다시 만들기, 관련 경험 재정렬, 분석) = 재현 키 비용
- 화면 흐름에서 한 번 눌러 나오는 호출은 OK. **스크립트로 반복 호출·대량 데이터 금지**. 개발 HUD 에 💰 카운터(`costMeter`) 있음

### 코드 구조
- **화면 = 로직 훅(controller) + view**. 훅은 데이터·검사·상태·버튼 켜짐·이동, view 는 그리기만. 검사·계산은 순수 함수(`fields.ts`·`step.ts`·`format.ts`)로 두고 테스트 → **P3·P4 에서는 view 만 갈아끼운다** (ROADMAP 2.9)
- 화면 파일에 `supabase`·`fetch` import 0개. 데이터는 `@/api` 의 훅으로
- 글자 수·개수 제한은 `src/constants/limits.ts`, 에러 코드는 `errors.ts`. 화면에 숫자 박지 않기
- 정책 모르면 `TODO(기획): 확인 필요` 달고 넘어감 (추측 금지)
- **라우트를 바꾸면 `docs/ROUTING.md` 먼저** 고친다. ROUTING 과 다르게 해야 할 이유가 생기면 **코드 전에 멈추고 물어본다**. 큰 결정도 멈추고 물어봄
- 3D: `src/three` 는 **3D 세션 소유**. 앱 코드는 `@/three`(lazy)·`@/three/lite` 만 import. `metro.config.js` 도 3D 세션 파일 (three 해석 한 줄만 예외로 고침)

### 고치기 전에 물어볼 파일
- 루트 `CLAUDE.md` (팀 파일): 바꿀 줄을 보여주고 OK
- `app.json`: OK 받고만
- `~/.zshrc` 등 셸 설정: 바꿀 줄 보여주고 OK
- Java 23 은 지우지 않음 — JDK 17 은 `scripts/with-jdk17.sh` 로 이 프로젝트에만

### 에러가 나면
- 같은 걸 두세 번 재시도하지 않는다. **에러 원문 + 원인 추정을 보여주고 멈춘다**

---

## 3. 진행 중·미뤄둔 것

| 무엇 | 어디 | 상태 |
|---|---|---|
| 하영이 누를 수동 확인 19줄 | `docs/마지막_확인.md` | 1~7(두 번째 계정 → Q&A 두 계정 흐름), 12 done_answer, 13·7 결정, 15·16 푸시(2차-b 뒤), 18·19 실기기 대기 |
| **출시 일정** (초안, 가장 빠르면 2/6 신청) | `docs/출시_일정.md` | 단계별 조건·담당·막는 것, 플레이 콘솔에 필요한 것 |
| **출시까지 남은 일** (디자인 말고 73개, 🔴 30개 — 전부 비공개 테스트 전) | `docs/출시_준비도.md` | 01/02 점검. 앱이 지금 할 수 있는 것은 그 문서의 (c) |
| 팀 질문 81개 (01/02. 🔴 15: R-08·S-12 도움이 됐어요 = 담기 · R-09 합친 알림 · R-10 후기 순서 · S-10 닉네임 중복 기준 · J-21 탈퇴 범위 · M-14 시안 동작 차이 · S-04 회차 DB · R-03 '특별한 일 없었어요' 제외 · J-01 처리방침·약관·계정 삭제 페이지 · M-01 디자인 일정 · T-01 푸시 계정 · T-02 서버 배포 · T-03 APK 배포·서명 키 · T-08 베타 비용) | `docs/팀_질문.md` (카톡용 문장 포함) | 팀 답 대기. 답 오면 해당 줄·ROADMAP 갱신 |
| 2차-b 원격 푸시 | ROADMAP, 마지막_확인 15·16 | 계정 명의 정해진 뒤. `pushDevice.ts` 는 이미 있음(권한 있으면 토큰 upsert, 로그아웃 때 삭제) |
| 폰 3D draw call **8/7** (예산 ≤ 7 넘음) | ROADMAP P5 메모 | 폰에만 임시저장 나무 블록 묶음이 하나 더. **3D 세션 몫** — 앱 세션은 고치지 않음 |
| ~~입력 `maxLength` 가 이모지를 UTF-16 으로 셈~~ | 12/31 끝 — 모든 입력칸이 새 `TextField`·`TextArea` | — |
| 명세 차이 | `docs/명세_차이.md` | B-10 해결, 나머지 기획·서버 답 대기 |
| **고정: release 한 바퀴** | 마지막_확인 '고정', ROADMAP 2.9 | 네이티브 패키지 추가·SDK 올린 뒤 매번 (아래 4장) |

---

## 4. 개발 환경 요령

- **Metro**: 포트 **8081** 이 이 앱 세션 Metro. `npx expo start --dev-client --port 8081` (`.env.local` 바꿨으면 `-c`). scratchpad `integ` 폴더는 3D 세션 것
- **에뮬레이터**: `emulator -avd Medium_Phone_API_37.0 -gpu host -no-snapshot-save` — **`-gpu host` 없으면 3D(expo-gl) 가 안 뜨거나 느림**. 숫자(fps·draw)는 참고만, 판단은 실기기
- **JDK 17**: `bash scripts/with-jdk17.sh <명령>` (전역 java 안 건드림). `npm run android:build` 가 이걸 부름
- **개발 빌드 설치**: `npm run android:build -- --no-bundler` (약 5분, Metro 따로 켜둔 상태)
- **release 한 바퀴 순서**
  1. (네이티브 설정 바뀌었으면) `npx expo prebuild --platform android` — `android/` 는 git 밖, 생성물. 고칠 건 `app.json` 플러그인으로 (예: `expo-build-properties` 의 expo-gl keep 규칙)
  2. **`npm run android:release`** = `check:release`(약관·처리방침·계정 삭제 주소 3개가 없으면 여기서 멈춤) → `assembleRelease` (R8 켜짐, 17~45분). **팀 밖 사람에게 나눠 주는 빌드는 이 명령으로만**
     - **팀원 테스트용**: `npm run android:release:team` — 주소 검사만 건너뛰고 시작 화면·설정에 '팀 테스트 빌드 · 날짜 · 커밋' 표시. **팀 빌드는 팀원 6명에게만, 밖으로 안 나감** (01/02 하영). 아이폰 팀원은 `npm run start:team` (`팀_테스트.md` 4·5장)
     - ⚠ **에뮬레이터 확인용** (검사 없음, 나눠 주지 않음): `bash scripts/with-jdk17.sh android/gradlew -p android assembleRelease`. 주소가 오기 전(J-01)엔 이걸로 한 바퀴
  3. `adb install -r android/app/build/outputs/apk/release/app-release.apk` → 홈 · 보관소(3D·리스트) · 경험 상세 · 질문 · 탐색·관련 경험·카드 · 찾아보기·활동 페이지 · 분석 · 알림함 · 프로필 · 설정 · 알림 설정 · 내보내기(PDF·공유 창). 쓰기 없이
  4. 죽으면 `adb logcat` FATAL + `android/app/build/outputs/mapping/release/mapping.txt` 로 바뀐 클래스 이름 찾기
  5. 배포 빌드는 `EXPO_PUBLIC_DEV_SESSION` 과 상관없이 늘 진짜 로그인 (01/02). 저장된 세션이 없으면 시작 화면 — 로그인된 상태로 보려면 개발 앱으로 한 번 켠 뒤 그 위에 설치
     `npm run check:secrets` (테스트 계정·mock·가짜 세션 파일) + 번들에 테스트 계정·service_role 없는지
  6. **개발 앱으로 되돌리기** — prebuild 를 다시 돌렸으면 `app-debug.apk` 가 지워져 있음 → `npm run android:build -- --no-bundler` 로 다시 만들며 설치 → Metro 붙는지·`[세션]` 로그 확인
- **딥링크 확인**: `adb shell am start -a android.intent.action.VIEW -d "drunkengenz://card/<id>"`
- **개발용 계정 1 ↔ 2**: `.env.local` 에 `EXPO_PUBLIC_DEV_LOGIN_EMAIL_2`·`_PASSWORD_2` 를 넣고 Metro `-c` → 설정 → 개발용 패널 (값은 하영이 넣음)
- **3D 흉내**: 개발 HUD 의 GL 실패 흉내 / 다시 시도 (`setSimulateGlFailure`)
- **타입**: `npm run gen:types:supabase` (Supabase), 서버 타입은 `@server-api` (openapi-typescript)

---

## 5. 읽을 순서

1. 이 문서
2. 루트 `CLAUDE.md` — 서비스·경계·용어 (팀 파일)
3. `mobile/docs/ROADMAP.md` — 0장 원칙, **P3·P4 절**, 2.9 화면 작업 원칙, 3장 현재 위치
4. `mobile/docs/ROUTING.md` — 화면 주소·가드·딥링크 (P4 화면마다 4장 그 줄)
5. `mobile/docs/마지막_확인.md`·`팀_질문.md` — 기다리는 것
6. `mobile/docs/명세_차이.md` — 명세와 다르게 간 곳
7. 화면별 점검표 `mobile/docs/spec/*_점검.md` (REC·EXP·QA·P6) — 그 화면 만질 때
8. `블록탑_구현명세_SPEC.md`·`mobile/docs/SPEC.md` — 3D 만질 때만
9. P3 시작하면: Figma(명금 시안) → `CLAUDE_DESIGN.md` 새로 씀 (ROADMAP P0-T1 에서 "P3 전에" 로 미뤄둔 것)
