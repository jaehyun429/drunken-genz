const fs = require('fs');
const path = require('path');

const { build, diff, latestSource, OUT, render, TOKENS_DIR } = require('./gen-tokens');

const file = (collections) => ({ collections: collections.map(([name, variables]) => ({ name, modes: [{ name: 'm', variables }] })) });
const num = (name, value) => ({ name, type: 'number', isAlias: false, value });
const color = (name, value) => ({ name, type: 'color', isAlias: false, value });
const alias = (name, collection, target) => ({ name, type: 'color', isAlias: true, value: { collection, name: target } });

test('tokens.ts 는 가장 새 JSON 으로 만든 것과 같다 (손으로 고치거나 다시 안 만들면 실패)', () => {
  const source = latestSource();
  const json = JSON.parse(fs.readFileSync(path.join(TOKENS_DIR, source), 'utf8'));
  expect(fs.readFileSync(OUT, 'utf8')).toBe(render(build(json), source));
});

test('alias 를 끝까지 풀고, 없는 변수·도는 alias 는 멈춘다', () => {
  const { tree } = build(file([['Primitives', [color('color/blue/300', '#6184BD')]], ['Tokens', [alias('button/primary-pressed', 'Tokens', 'a'), alias('a', 'Primitives', 'color/blue/300')]]]));
  expect(tree.token.button.primaryPressed).toBe('#6184BD');
  expect(() => build(file([['Tokens', [alias('a', 'Primitives', 'x')]]]))).toThrow('변수 없음');
  expect(() => build(file([['Tokens', [alias('a', 'Tokens', 'b'), alias('b', 'Tokens', 'a')]]]))).toThrow('돌고 있음');
});

test('겹치는 간격은 Primitives 를 쓰고 다른 값·한쪽만 있는 값을 알린다', () => {
  const { tree, warnings } = build(file([
    ['Service System', [num('spacing-1', 4), num('spacing-7', 32)]],
    ['Primitives', [num('spacing/spacing-1', 4), num('spacing/spacing-6', 24), num('spacing/spacing-7', 28), num('spacing-1/2', 2)]],
  ]));
  expect(tree.primitive.spacing).toEqual({ 1: 4, 6: 24, 7: 28, half: 2 });
  expect(warnings).toEqual(['spacing-6: Primitives 24 / Service System 없음', 'spacing-7: Primitives 28 / Service System 32']);
});

test('앱에 없는 굵기·모르는 컬렉션은 추측하지 않고 멈춘다', () => {
  const value = { fontSize: 14, fontFamily: 'SUIT Variable', fontWeight: 'SemiBold', lineHeight: 18, lineHeightUnit: 'PIXELS', letterSpacing: 0, letterSpacingUnit: 'PERCENT', textCase: 'ORIGINAL', textDecoration: 'NONE' };
  expect(() => build(file([['Typography', [{ name: 'Text font/Body-S', type: 'typography', isAlias: false, value }]]]))).toThrow('앱에 없는 글꼴');
  expect(() => build(file([['Dark', []]]))).toThrow('모르는 컬렉션');
});

test('바뀐 토큰: 추가·삭제·변경', () => {
  expect(diff({ a: 1, b: 2, c: 3 }, { a: 1, b: 5, d: 4 })).toEqual(['~ b: 2 → 5', '- c (전: 3)', '+ d: 4']);
});
