// 피그마에 아직 없는 용도 토큰의 임시값. 색은 원재료(primitive)에서만 고른다
// TODO(디자인): 팀_질문 M-09 — 새 버전 JSON 에 생기면 여기서 지우고 token 으로 바꾼다
import { primitive } from './tokens';

const { neutral, blue, red } = primitive.color;

export const pending = {
  // 비활성 버튼·글자
  disabled: { background: neutral[200], text: neutral[400] },
  // 에러 글자·테두리
  error: { text: red[300], border: red[300] },
  // 모달·시트 뒤 어두운 막
  dim: 'rgba(0, 0, 0, 0.4)',
  chip: {
    selected: { background: blue[300], border: blue[300], text: neutral[100] },
    unselected: { background: neutral[0], border: neutral[300], text: neutral[600] },
  },
  divider: neutral[200],
} as const;
