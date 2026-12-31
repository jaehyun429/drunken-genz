// 피그마 아이콘 SVG → PNG(1~4배) + 이름 목록 (npm run icons:gen)
// 원본 assets/icons/svg/{이름}-{20|32}.svg (피그마 Foundation "Icons" 90:1952) → assets/icons/png/*.png, src/components/Icon/icons.ts
// 왜 PNG 인가: react-native-svg 는 네이티브 모듈이라 앱을 다시 빌드해야 한다. 아이콘이 전부 단색·두 크기뿐이라 PNG + tintColor 로 충분
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SVG_DIR = path.join(ROOT, 'assets/icons/svg');
const PNG_DIR = path.join(ROOT, 'assets/icons/png');
const OUT = path.join(ROOT, 'src/components/Icon/icons.ts');
const SIZES = [20, 32];
const SCALES = [1, 2, 3, 4];

// SVG 파일 이름들 → 아이콘 이름들. 두 크기가 다 있어야 한다
function iconNames(files) {
  const names = [...new Set(files.filter((f) => f.endsWith('.svg')).map((f) => f.replace(/-(20|32)\.svg$/, '')))].sort();
  for (const name of names) for (const size of SIZES) if (!files.includes(`${name}-${size}.svg`)) throw new Error(`아이콘 파일이 없음: ${name}-${size}.svg`);
  return names;
}

function renderIcons(names) {
  const line = (name) => `  '${name}': { ${SIZES.map((s) => `${s}: require('../../../assets/icons/png/${name}-${s}.png')`).join(', ')} },`;
  return [
    '// ⚠️ 자동 생성 파일 — 손으로 고치지 않는다. assets/icons/svg 를 바꾸고 npm run icons:gen (scripts/gen-icons.js)',
    "import type { ImageRequireSource } from 'react-native';",
    '',
    'export const ICONS = {',
    ...names.map(line),
    '} satisfies Record<string, Record<20 | 32, ImageRequireSource>>;',
    '',
  ].join('\n');
}

async function main() {
  const sharp = require('sharp');
  const names = iconNames(fs.readdirSync(SVG_DIR));
  fs.mkdirSync(PNG_DIR, { recursive: true });
  await Promise.all(
    names.flatMap((name) =>
      SIZES.flatMap((size) =>
        SCALES.map((scale) =>
          sharp(path.join(SVG_DIR, `${name}-${size}.svg`), { density: 72 * scale })
            .resize(size * scale, size * scale)
            .png({ compressionLevel: 9 })
            .toFile(path.join(PNG_DIR, `${name}-${size}${scale === 1 ? '' : `@${scale}x`}.png`)),
        ),
      ),
    ),
  );
  fs.writeFileSync(OUT, renderIcons(names));
  console.log(`아이콘 ${names.length}종 × ${SIZES.join('·')} → PNG ${names.length * SIZES.length * SCALES.length}개`);
}

module.exports = { iconNames, renderIcons, SVG_DIR, OUT };
if (require.main === module) void main();
