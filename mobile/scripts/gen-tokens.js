// 피그마 변수 JSON → src/theme/tokens.ts (ROADMAP P3-T1). 실행: npm run tokens:gen
// - 원본: design/tokens/figma-variables_v{N}.json 중 N 이 가장 큰 것 (명금님이 버전을 올려서 줌)
// - 바뀐 토큰 목록: 지난번 결과(design/tokens/last-generated.json)와 비교 → 같은 파일 이름으로 덮어써도 찾아냄
// - npm run tokens:gen -- --check : 파일을 쓰지 않고, tokens.ts 가 원본과 맞는지만 확인
// 모르는 모양(새 종류의 변수·굵기·글꼴)이 오면 추측하지 않고 멈춘다
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TOKENS_DIR = path.join(ROOT, 'design/tokens');
const OUT = path.join(ROOT, 'src/theme/tokens.ts');
const SNAPSHOT = path.join(TOKENS_DIR, 'last-generated.json');

// 안드로이드는 가변 글꼴 굵기가 안 맞을 수 있어 굵기마다 파일 하나. 이름은 src/theme/fonts.ts 와 같아야 함
const FONT_FILES = { Medium: 'SUIT-Medium', Bold: 'SUIT-Bold' };
const FIGMA_FONT = 'SUIT Variable';

// 피그마에서 '/' 는 폴더라 'spacing-1/2' 가 'spacing-1' 폴더 안의 '2' 로 읽힘 → 뜻(1의 절반)대로 옮김. TODO(디자인): 이름 M-08
const RENAME = { 'spacing-1/2': 'spacing/half' };
// 'Service System' 은 Primitives 간격과 겹쳐서 내보내지 않고 비교만. TODO(디자인): 어느 쪽이 기준인지 M-07
const COMPARE_ONLY = 'Service System';
const GROUPS = { Primitives: 'primitive', Tokens: 'token', Typography: 'typography', Effects: 'effect' };

const camel = (s) => {
  const words = s.split(/[^A-Za-z0-9]+/).filter(Boolean);
  return words.map((w, i) => (i === 0 ? w[0].toLowerCase() : w[0].toUpperCase()) + w.slice(1)).join('');
};

// 'color/blue/100' → ['color','blue','100'], 'spacing/spacing-1' → ['spacing','1'], 'border-radius/radius-full' → ['radius','full']
function toPath(name) {
  const parts = (RENAME[name] ?? name).split('/');
  if (parts[0] === 'border-radius') parts[0] = 'radius';
  return parts.map((p, i) => camel(i > 0 && p.startsWith(`${parts[0]}-`) ? p.slice(parts[0].length + 1) : p));
}

const round = (n) => Math.round(n * 100) / 100;
const rgba = ({ r, g, b, a }) => `rgba(${[r, g, b].map((v) => Math.round(v * 255)).join(', ')}, ${round(a)})`;

function typography(name, v) {
  const fontFamily = FONT_FILES[v.fontWeight];
  if (v.fontFamily !== FIGMA_FONT || !fontFamily) throw new Error(`${name}: 앱에 없는 글꼴 ${v.fontFamily} ${v.fontWeight} — 글꼴 파일과 FONT_FILES 를 먼저 추가`);
  if (v.lineHeightUnit !== 'PIXELS' || !['PERCENT', 'PIXELS'].includes(v.letterSpacingUnit)) throw new Error(`${name}: 모르는 단위`);
  if (v.textCase !== 'ORIGINAL' || v.textDecoration !== 'NONE') throw new Error(`${name}: textCase·textDecoration 은 아직 지원 안 함`);
  // fontWeight 는 일부러 안 넣음 — 넣으면 안드로이드가 이미 굵은 파일을 또 굵게 그릴 수 있음
  const letterSpacing = v.letterSpacingUnit === 'PERCENT' ? round((v.fontSize * v.letterSpacing) / 100) : v.letterSpacing;
  return { fontFamily, fontSize: v.fontSize, lineHeight: v.lineHeight, letterSpacing };
}

function effect(name, { effects }) {
  if (effects.every((e) => e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW')) {
    return {
      boxShadow: effects.map((e) => ({
        offsetX: e.offset.x,
        offsetY: e.offset.y,
        blurRadius: e.radius,
        spreadDistance: e.spread,
        color: rgba(e.color),
        ...(e.type === 'INNER_SHADOW' ? { inset: true } : {}),
      })),
    };
  }
  if (effects.length === 1 && effects[0].type === 'LAYER_BLUR') return { blurRadius: round(effects[0].radius) };
  throw new Error(`${name}: 모르는 효과 ${effects.map((e) => e.type).join(', ')}`);
}

// JSON → { tree(중첩), flat(변수 이름 → 값, 비교용), warnings }
function build(json) {
  const vars = new Map();
  for (const c of json.collections) {
    if (c.name !== COMPARE_ONLY && !GROUPS[c.name]) throw new Error(`모르는 컬렉션 '${c.name}'`);
    if (c.modes.length !== 1) throw new Error(`'${c.name}' 모드가 ${c.modes.length}개 — 다크 모드 등은 아직 지원 안 함`);
    for (const v of c.modes[0].variables) vars.set(`${c.name}:${v.name}`, v);
  }
  const resolve = (key, seen = []) => {
    const v = vars.get(key);
    if (!v) throw new Error(`alias 가 가리키는 변수 없음: ${key} (${seen.join(' → ')})`);
    if (seen.includes(key)) throw new Error(`alias 가 돌고 있음: ${[...seen, key].join(' → ')}`);
    return v.isAlias ? resolve(`${v.value.collection}:${v.value.name}`, [...seen, key]) : v;
  };

  const tree = {};
  const flat = {};
  const warnings = [];
  for (const [key, v] of vars) {
    const collection = key.slice(0, key.indexOf(':'));
    const raw = resolve(key);
    let value;
    if (raw.type === 'color' || raw.type === 'number') value = raw.value;
    else if (raw.type === 'typography') value = typography(v.name, raw.value);
    else if (raw.type === 'effect') value = effect(v.name, raw.value);
    else throw new Error(`${v.name}: 모르는 종류 ${raw.type}`);
    flat[key] = value;
    if (collection === COMPARE_ONLY) continue;

    const keys = [GROUPS[collection], ...toPath(v.name)];
    const leaf = keys.pop();
    let node = tree;
    for (const k of keys) node = node[k] ??= {};
    if (leaf in node) throw new Error(`${v.name}: 이름이 겹침 (${[...keys, leaf].join('.')})`);
    node[leaf] = value;
  }

  // 겹치는 간격 비교 (한쪽에만 있는 것도)
  const pick = (c) => new Map([...vars].filter(([k]) => k.startsWith(`${c}:`)).map(([, v]) => [v.name.split('/').pop(), v]).filter(([n]) => /^spacing-\d+$/.test(n)));
  const service = pick(COMPARE_ONLY);
  const base = pick('Primitives');
  if (service.size) {
    for (const name of [...new Set([...base.keys(), ...service.keys()])].sort()) {
      const a = base.get(name)?.value;
      const b = service.get(name)?.value;
      if (a !== b) warnings.push(`${name}: Primitives ${a ?? '없음'} / ${COMPARE_ONLY} ${b ?? '없음'}`);
    }
  }
  return { tree, flat, warnings };
}

function print(value, indent = 0) {
  const pad = '  '.repeat(indent + 1);
  if (Array.isArray(value)) return `[\n${value.map((v) => `${pad}${print(v, indent + 1)},\n`).join('')}${'  '.repeat(indent)}]`;
  if (value && typeof value === 'object') {
    const rows = Object.entries(value).map(([k, v]) => `${pad}${/^([A-Za-z_$][\w$]*|\d+)$/.test(k) ? k : `'${k}'`}: ${print(v, indent + 1)},\n`);
    return `{\n${rows.join('')}${'  '.repeat(indent)}}`;
  }
  return typeof value === 'string' ? `'${value}'` : String(value);
}

function render({ tree, warnings }, source) {
  const head = [
    '// ⚠️ 자동 생성 파일 — 손으로 고치지 않는다. 고칠 땐 피그마 변수 JSON 을 새로 받아 npm run tokens:gen',
    `// 원본: design/tokens/${source} · 만드는 곳: scripts/gen-tokens.js`,
    '// 화면·부품은 이 파일 대신 @/theme 에서 가져온다. primitive(원재료)보다 token(용도)을 먼저 쓴다',
    ...(warnings.length ? ['// TODO(디자인): 간격이 두 곳에서 다름 — 임시로 Primitives 를 씀 (팀_질문 M-07)', ...warnings.map((w) => `//   ${w}`)] : []),
  ];
  const groups = Object.entries(tree).map(([k, v]) => `export const ${k} = ${print(v)} as const;\n`);
  return `${head.join('\n')}\n\n${groups.join('\n')}`;
}

function diff(before, after) {
  const show = (v) => (typeof v === 'object' ? JSON.stringify(v) : String(v));
  const out = [];
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!(k in before)) out.push(`+ ${k}: ${show(after[k])}`);
    else if (!(k in after)) out.push(`- ${k} (전: ${show(before[k])})`);
    else if (show(before[k]) !== show(after[k])) out.push(`~ ${k}: ${show(before[k])} → ${show(after[k])}`);
  }
  return out;
}

function latestSource() {
  const files = fs.readdirSync(TOKENS_DIR).map((f) => ({ f, n: Number(/^figma-variables_v(\d+)\.json$/.exec(f)?.[1]) })).filter((x) => x.n);
  if (!files.length) throw new Error(`${TOKENS_DIR} 에 figma-variables_v{N}.json 이 없음`);
  return files.sort((a, b) => b.n - a.n)[0].f;
}

function main() {
  const source = latestSource();
  const built = build(JSON.parse(fs.readFileSync(path.join(TOKENS_DIR, source), 'utf8')));
  const text = render(built, source);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== text) {
      console.error(`❌ src/theme/tokens.ts 가 ${source} 와 다름 → npm run tokens:gen`);
      process.exit(1);
    }
    console.log(`✅ tokens.ts = ${source}`);
    return;
  }
  const before = fs.existsSync(SNAPSHOT) ? JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8')) : null;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, text);
  fs.writeFileSync(SNAPSHOT, `${JSON.stringify({ source, values: built.flat }, null, 2)}\n`);
  console.log(`✅ ${source} → src/theme/tokens.ts (변수 ${Object.keys(built.flat).length}개)`);
  if (!before) console.log('처음 만듦 — 비교할 지난 결과 없음');
  else {
    const changes = diff(before.values, built.flat);
    console.log(changes.length ? `바뀐 토큰 ${changes.length}개 (${before.source} → ${source}):\n${changes.map((c) => `  ${c}`).join('\n')}` : `바뀐 토큰 없음 (${before.source} → ${source})`);
  }
  if (built.warnings.length) console.log(`⚠️ 간격이 두 곳에서 다름 (Primitives 를 씀):\n${built.warnings.map((w) => `  ${w}`).join('\n')}`);
}

module.exports = { build, diff, render, latestSource, TOKENS_DIR, OUT };
if (require.main === module) main();
