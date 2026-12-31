const fs = require('fs');

const { iconNames, renderIcons, SVG_DIR, OUT } = require('./gen-icons');

test('icons.ts 가 svg 폴더와 같다 (다르면 npm run icons:gen)', () => {
  expect(fs.readFileSync(OUT, 'utf8')).toBe(renderIcons(iconNames(fs.readdirSync(SVG_DIR))));
});

test('한 크기만 있으면 멈춘다', () => {
  expect(() => iconNames(['plus-20.svg'])).toThrow('plus-32.svg');
});
