# CLAUDE_DESIGN.md — 디자인을 코드로 옮기는 규칙 (초안)

> 위치: `mobile/docs/CLAUDE_DESIGN.md` · v0.1 초안 · 2026-12-31
> 어떻게 보이는지는 디자인(명금)이 정한다. 이 문서는 그걸 앱에 **어떻게 옮기는지**만 적는다
> 피그마에서 아직 안 읽은 값은 추측으로 채우지 않는다

## 1. 원칙

1. **view 만 바꾼다.** 로직 훅(`use…`)은 그대로 (ROADMAP 2.9). 디자인 때문에 훅을 고쳐야 하면 멈추고 묻는다
2. **색·글자·간격은 `@/theme` 에서만.** 직접 쓰면 lint 에러 (`local/no-hardcoded-style`, 12/31). 예외는 홈·보관소 블록 파일 5개뿐 — 시안 입힐 때 `eslint.config.js` 에서 지움
3. **부품 먼저, 화면은 조립.** 화면을 만들다 부품이 부족하면 부품부터 (ROADMAP P4)
4. **피그마에 없는 건 만들지 않는다.** 임시값은 `TODO(디자인)` + `팀_질문.md` 명금 절
5. **시안이 없는 화면은 레이아웃만** (루트 CLAUDE.md 13장)

## 2. 토큰

| 무엇 | 어디 |
|---|---|
| 원본 | `design/tokens/figma-variables_v{N}.json` (명금님이 버전을 올려서 줌, 지난 버전은 지우지 않음) |
| 만들기 | 새 JSON 을 넣고 `npm run tokens:gen` → 바뀐 토큰 목록이 나옴 → 목록을 보고 갤러리에서 확인 → JSON·`tokens.ts`·`last-generated.json` 을 같이 커밋 |
| 결과 | `src/theme/tokens.ts` — **손으로 고치지 않음** (테스트가 원본과 비교) |
| 임시값 | `src/theme/pending.ts` — 피그마에 아직 없는 용도. 토큰이 생기면 여기서 지움 |
| 쓰기 | `import { token, primitive, typography, effect, pending } from '@/theme'` |

**고르는 순서**: `token`(용도) → 없으면 `pending`(임시) → 그것도 없으면 `primitive`(원재료)를 바로 쓰지 말고 `pending` 에 용도를 추가하고 질문을 남긴다. 간격·모서리는 용도 토큰이 없으니 `primitive.spacing`·`radius` 를 바로 쓴다.

이름 규칙: 피그마 `button/primary-pressed` → `token.button.primaryPressed`, `Text font/Body-M` → `typography.textFont.bodyM`

### 글꼴
- SUIT v2.0.5, **Medium·Bold 두 파일**. 라이선스 OFL 1.1 (`assets/fonts/OFL.txt`): 앱에 넣어 배포해도 됨, 글꼴만 따로 팔 수 없음, 고친 글꼴에 SUIT 이름을 쓸 수 없음 (→ 글자를 덜어내는 등 파일을 고치지 않는다)
- 굵기는 `fontWeight` 가 아니라 `fontFamily` 로. `style={[typography.textFont.bodyB, { color: token.text.primary }]}`

### 그림자·흐림
- `effect.elevation[100]` 을 style 에 그대로 넣는다 (RN `boxShadow`, 여러 겹 됨. 안드로이드 9 이상)
- `effect.scrollBlur` 는 숫자만 있음. RN 에는 화면 흐림이 없어 `expo-blur` 가 필요 = 네이티브 추가·다시 빌드 → 어디에 쓰는지 정해진 뒤 (M-11)

## 3. 화면 크기·여백

기준 프레임 402×874 (아이폰), 상태바 62 · 머리말 56. 아래 탭바는 화면 위에 떠 있어서 내용이 그 밑까지 내려간다(부품 `bottom-navbar-margin` 70). 좌우 여백은 첫 화면(HOME-01a)을 만들 때 노드를 읽어 적는다.

## 4. 부품

순서: 버튼 → 칩 → 입력칸 → 카드 → 시트·확인 창 → 토스트 → 빈 상태. 목록과 피그마 대조는 [`design/부품_대조.md`](design/부품_대조.md).

새 부품은 `@/components` 에서 가져온다 (옛 `@/ui/wire` 는 화면 교체 때 없앰). 아이콘은 `<Icon name>` 만 쓰고, 추가는 SVG 를 `assets/icons/svg` 에 넣고 `npm run icons:gen`.

부품 하나 끝내는 기준: 갤러리에 모든 상태 · 긴 글자/빈 값에도 안 깨짐 · 토큰만 사용 · 누르는 곳 44pt 이상 · 스크린리더 이름 · 피그마 스크린샷과 차이 기록

## 5. 화면

화면 ↔ 프레임 표는 [`design/FIGMA_구조.md`](design/FIGMA_구조.md). 만드는 순서와 레시피는 ROADMAP P4. 화면마다 하영 OK.

## 6. 움직임

디자이너 주석은 [`design/FIGMA_구조.md`](design/FIGMA_구조.md) 5.2. 앱과 다른 곳은 5.3 — 답이 올 때까지 동작은 앱대로, 모양만 시안대로.

## 7. 3D

`docs/SPEC.md` 가 기준, `src/three` 는 3D 세션 담당. 분야 9색 토큰이 필요하다 (M-04). 3D 색은 지금 `src/three/theme.ts` 에 따로 있다.

## 8. 미결 질문 (D-xx)

다른 문서가 가리키는 번호. 새 질문은 `팀_질문.md` 명금 절(M-xx)에 쌓는다.

| 번호 | 내용 | 상태 |
|---|---|---|
| D-01 | 홈 3D = 바닥에 흩어놓기, 드래그로 전체 회전, 블록 탭 → 가운데로 | 확정 (12/01) |
| D-06 · D-10 | 완성/미완성이 데이터로 무엇인지, 생김새도 다른지 | 대기 (M-03) |
| D-07 | 나무결 PNG | 대기 (M-06) |
| D-08 | 서비스 이름 | 대기 (T-05) |
| D-16 · D-17 · D-18 | 무광 확정 · 나무결 방향 · 지붕 질감 | 대기 (M-06) |
| D-02~D-05 · D-09 · D-11 | **내용이 레포에 없음** (ROADMAP 에 번호만. D-09 는 보관소 관련) — 하영이 알면 채우기 | ❓ |

## 9. 결정 기록

| 날짜 | 결정 |
|---|---|
| 12/01 | 화면은 주소로 id 만 받는다 (ROUTING 원칙 2) · D-01 |
| 12/31 | 토큰 원본은 MCP 가 아니라 명금님이 주는 JSON · 간격은 임시로 Primitives 기준 (M-07) · SUIT 는 고정 파일 2개 |
| 01/02 | 기획 회의 결정 (`결정_0102.md`) 중 모양에 닿는 것 — 저장 버튼은 6단계부터 · 저장 완료에 공개 범위(프로필은 잠김) + "앞으로 모든 글" 체크 · 공개 미리보기의 연락처 경고와 "그대로 공개" · 탑은 20개까지 + "경험 더보기" · 내 기록 상세에 더 적어보기 질문·답. 시안이 없어 지금 부품으로만 만듦 |
