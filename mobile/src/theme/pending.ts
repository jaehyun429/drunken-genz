// 피그마에 아직 없는 용도 토큰의 임시값. 색은 원재료(primitive)에서만 고른다
// TODO(디자인): 팀_질문 M-09 — 새 버전 JSON 에 생기면 여기서 지우고 token 으로 바꾼다
import { primitive, token } from './tokens';

const { neutral, blue, red, yellow, purple, brown } = primitive.color;

export const pending = {
  // 주의 안내 상자 (프로필 편집 PRF-⑪). TODO(디자인): M-09 용도 토큰
  noticeWarning: { background: yellow[100], border: yellow[300] },
  // 비활성 버튼·글자
  disabled: { background: neutral[200], text: neutral[400] },
  // 에러 글자·테두리
  error: { text: red[300], border: red[300] },
  // 모달·시트 뒤 어두운 막
  dim: 'rgba(0, 0, 0, 0.4)',
  // 칩: 색은 피그마 Chip(118:386) 그대로. 용도 토큰 이름만 아직 없음 (M-09 ④ · M-10)
  chip: {
    unselected: { background: token.surface.primary, border: token.border.default.color, text: token.text.secondary },
    selected: {
      blue: { background: blue[100], border: token.border.brand.color, text: token.text.brand },
      yellow: { background: yellow[100], border: yellow[300], text: yellow[300] },
      purple: { background: purple[100], border: purple[300], text: purple[300] },
    },
  },
  divider: neutral[200],
  // 카드를 누르고 있을 때 (시안 없음)
  cardPressed: neutral[200],
  // 체크박스 모서리: 피그마 값 5 (118:393). 모서리 토큰은 8 부터라 이름이 없음
  checkboxRadius: 5,
  // view-toggle(70:4092)에서 안 고른 아이콘. 피그마 그림에서 잰 값 #A4A4A4
  viewToggleIdle: neutral[400],
  // 시트 바탕·손잡이 (137:1625). 그라데이션 변수 gradient/blue-neutral · brown-neutral 이 토큰 JSON 에 없어 원재료로 적음
  sheet: {
    default: { from: token.surface.primary, to: token.surface.primary, grabber: neutral[300] },
    blue: { from: blue[200], to: neutral[100], grabber: blue[300] },
    brown: { from: brown[100], to: neutral[100], grabber: brown[200] },
  },
  // 보관소 블록 카드 (146:2204 · 140:4296)
  block: {
    draftBackground: brown[0],
    draftIcon: brown[200],
    savedIcon: red[300],
    slide: { edit: neutral[400], pin: blue[300], remove: red[300] },
  },
  // 토글: 피그마가 원재료 색을 바로 씀 (116:2523)
  toggle: { on: token.button.primary, off: neutral[300], thumb: neutral[0] },
} as const;
