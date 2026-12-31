// 우리 앱 전용 lint 규칙. no-restricted-syntax 는 이미 'error' 로 쓰고 있어서 (테스트 계정) 'warn' 규칙은 따로 만든다
const SIZE = /^(fontSize|lineHeight|letterSpacing|fontWeight|gap|rowGap|columnGap|border\w*Radius|(padding|margin)\w*)$/;
const COLOR = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|hsl)a?\(.*\))$/i;
const COLOR_KEY = /(^color|Color)$/;

const keyName = (p) => p.key.name ?? p.key.value;
// -8 도 숫자로. 0 은 토큰이 필요 없음
const isNumber = (n) => (n.type === 'UnaryExpression' ? isNumber(n.argument) : n.type === 'Literal' && typeof n.value === 'number' && n.value !== 0);

// 파일마다 한 줄만 알린다 (첫 위치 + 개수) — 와이어프레임을 바꾸는 동안 수백 줄이 다른 경고를 묻지 않게
const noHardcodedStyle = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { found: '직접 쓴 색 {{colors}}개 · 크기 {{sizes}}개 → @/theme 토큰으로 (색 token, 글자 typography, 간격·모서리 primitive.spacing·radius)' },
  },
  create(context) {
    const colors = new Set();
    const sizes = new Set();
    return {
      Literal(node) {
        if (typeof node.value === 'string' && COLOR.test(node.value)) colors.add(node);
      },
      Property(node) {
        if (node.computed) return;
        const name = keyName(node);
        const { value } = node;
        // 'white' 같은 색 이름. 조건식(a ? 'white' : …)까지는 안 봄
        if (COLOR_KEY.test(name) && value.type === 'Literal' && /^[a-z]+$/i.test(value.value) && value.value !== 'transparent') colors.add(value);
        if (SIZE.test(name) && (isNumber(value) || (name === 'fontWeight' && value.type === 'Literal'))) sizes.add(value);
      },
      'Program:exit'() {
        const [first] = [...colors, ...sizes].sort((a, b) => a.range[0] - b.range[0]);
        if (first) context.report({ node: first, messageId: 'found', data: { colors: colors.size, sizes: sizes.size } });
      },
    };
  },
};

module.exports = { rules: { 'no-hardcoded-style': noHardcodedStyle } };
