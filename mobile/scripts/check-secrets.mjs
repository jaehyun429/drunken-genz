// 배포용 번들에 테스트 계정 값이 없는지 검사 (ROADMAP P2-T3, 3겹 막기의 3번째). npm run check:secrets
// 1) .env.local 을 Expo 와 같은 방식으로 읽어 EXPO_PUBLIC_DEV_LOGIN_EMAIL·_PASSWORD 값을 메모리에만 둔다 (출력하지 않음)
// 2) expo export 로 배포용(production, __DEV__=false) 웹·안드로이드 번들을 임시 폴더에 만든다
// 3) 모든 파일의 바이트에서 그 값(UTF-8·UTF-16)과 변수 이름 접두어를 찾는다. 하나라도 있으면 실패 (파일 이름만 보여줌)
// 4) 소스맵의 파일 목록에서 개발 전용 파일(mock 저장소·가짜 세션 등)을 찾는다 — 배포 번들에 하나라도 있으면 실패 (01/02)
// --control: 개발용(--dev) 안드로이드 번들에서는 값이 "찾아져야" 정상 — 검사기가 제대로 찾는지 확인할 때만
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = new URL('..', import.meta.url).pathname;
require('@expo/env').load(root, { silent: true });

const control = process.argv.includes('--control');
const secrets = [
  ['EXPO_PUBLIC_DEV_LOGIN_EMAIL', process.env.EXPO_PUBLIC_DEV_LOGIN_EMAIL],
  ['EXPO_PUBLIC_DEV_LOGIN_PASSWORD', process.env.EXPO_PUBLIC_DEV_LOGIN_PASSWORD],
  // 계정 2 (12/29, Q&A 두 사람 확인용)
  ['EXPO_PUBLIC_DEV_LOGIN_EMAIL_2', process.env.EXPO_PUBLIC_DEV_LOGIN_EMAIL_2],
  ['EXPO_PUBLIC_DEV_LOGIN_PASSWORD_2', process.env.EXPO_PUBLIC_DEV_LOGIN_PASSWORD_2],
].filter(([, value]) => value);
if (secrets.length === 0) console.log('check:secrets — 테스트 계정 값이 없어(.env.local) 값은 못 찾아봄. 변수 이름과 개발 전용 파일만 검사');

// 배포 번들에 있으면 안 되는 파일 (프로젝트 폴더 기준 앞부분)
const DEV_ONLY = ['src/api/mock/', 'src/api/__fixtures__/', 'src/auth/fakeSession.', 'src/features/settings/screens/CrashTest.'];
// 배포 번들에 있으면 안 되는 개발용 글자 (01/02)
const DEV_TEXTS = ['에러 화면 보기'];
function devOnlySources(mapFile) {
  const { sources = [], sections = [] } = JSON.parse(readFileSync(mapFile, 'utf8'));
  const all = [...sources, ...sections.flatMap((x) => x.map?.sources ?? [])].map((x) => x.replaceAll('\\', '/'));
  return { total: all.length, hits: [...new Set(all.flatMap((x) => DEV_ONLY.filter((d) => x.includes(d)).map((d) => x.slice(x.indexOf(d)))))] };
}
// 값을 그대로, 그리고 Hermes 가 UTF-16 으로 넣는 경우까지
const needles = secrets.flatMap(([name, value]) => [
  { label: `${name} 값`, bytes: Buffer.from(value, 'utf8') },
  { label: `${name} 값(UTF-16)`, bytes: Buffer.from(value, 'utf16le') },
]);
// 변수 이름도 찾는다: 남아 있으면 Expo 가 값을 못 넣은(지우지 못한) process.env 참조가 있다는 뜻. Hermes 는 한글 섞인 글자를 UTF-16 으로 넣는다
needles.push(
  { label: '변수 이름 EXPO_PUBLIC_DEV_LOGIN_', bytes: Buffer.from('EXPO_PUBLIC_DEV_LOGIN_', 'utf8') },
  { label: '변수 이름 EXPO_PUBLIC_DEV_LOGIN_(UTF-16)', bytes: Buffer.from('EXPO_PUBLIC_DEV_LOGIN_', 'utf16le') },
);

// 웹 번들은 한글을 \\uXXXX 로 바꿔 넣을 수도 있어 그 모양도 찾는다
const escaped = (t, upper) => [...t].map((c) => { const h = c.charCodeAt(0).toString(16).padStart(4, '0'); return c.charCodeAt(0) > 127 ? `\\u${upper ? h.toUpperCase() : h}` : c; }).join('');
const devTextNeedles = DEV_TEXTS.flatMap((t) => [Buffer.from(t, 'utf8'), Buffer.from(t, 'utf16le'), Buffer.from(escaped(t, false), 'utf8'), Buffer.from(escaped(t, true), 'utf8')].map((bytes) => ({ label: `개발용 글자 "${t}"`, bytes, devText: true })));
needles.push(...devTextNeedles);

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

// control 은 안드로이드로: 개발용 웹은 파일 해시가 모두 같아 같은 이름의 화면 파일이 서로 덮어써져 일부가 사라진다 (01/02 확인)
const platforms = control ? ['android'] : ['web', 'android'];
// 웹·안드로이드 번들은 서로 상관없어 동시에 만든다 (폴더도 따로)
const exportBundle = (platform, dir) =>
  new Promise((resolve) => {
    const args = ['expo', 'export', '--platform', platform, '--output-dir', dir, '--source-maps', ...(control ? ['--dev'] : [])];
    const p = spawn('npx', args, { cwd: root, env: { ...process.env, CI: '1' } });
    let log = '';
    p.stdout.on('data', (d) => (log += d));
    p.stderr.on('data', (d) => (log += d));
    p.on('error', (e) => resolve({ status: -1, log: String(e) }));
    p.on('close', (status) => resolve({ status, log }));
  });
const out = mkdtempSync(join(tmpdir(), 'check-secrets-'));
let leaked = false;
try {
  const results = await Promise.all(platforms.map((p) => exportBundle(p, join(out, p))));
  for (const [i, platform] of platforms.entries()) {
    const dir = join(out, platform);
    const r = results[i];
    if (r.status !== 0) {
      console.error(`check:secrets — ${platform} export 실패 (exit ${r.status})\n${r.log.split('\n').slice(-15).join('\n')}`);
      process.exit(2);
    }
    // 소스맵(.map)은 원본 코드가 그대로 들어 있어 값 검사에서 빼고, 어떤 파일이 묶였는지 보는 데만 쓴다 (앱에는 안 들어감)
    const everything = files(dir);
    const maps = everything.filter((f) => f.endsWith('.map')).map(devOnlySources);
    const list = everything.filter((f) => !f.endsWith('.map'));
    const sourceCount = maps.reduce((n, m) => n + m.total, 0);
    if (sourceCount === 0) {
      console.error(`check:secrets — ${platform} 소스맵이 비어 있어 개발 전용 파일을 검사할 수 없음`);
      process.exit(2);
    }
    const devFiles = [...new Set(maps.flatMap((m) => m.hits))];
    let bytes = 0;
    const found = [];
    let textHits = 0;
    for (const f of list) {
      const buf = readFileSync(f);
      bytes += buf.length;
      for (const n of needles) {
        if (!buf.includes(n.bytes)) continue;
        found.push(`${relative(dir, f)} ← ${n.label}`);
        if (n.devText) textHits += 1;
      }
    }
    const mb = (bytes / 1024 / 1024).toFixed(1);
    console.log(`${platform}${control ? '(개발용)' : '(배포용)'}: 파일 ${list.length}개 · ${mb}MB → ${found.length ? `발견 ${found.length}곳` : '없음'}`);
    for (const line of found) console.log(`  ${line}`);
    console.log(`  묶인 파일 ${sourceCount}개 중 개발 전용: ${devFiles.length ? `${devFiles.length}개` : '없음'}`);
    for (const f of devFiles.slice(0, 20)) console.log(`  ${f}`);
    if (control) leaked = devFiles.length > 0 && textHits > 0 && (secrets.length === 0 || found.length > textHits);
    else if (found.length || devFiles.length) leaked = true;
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}

if (control) {
  console.log(leaked ? 'control 통과: 개발용 번들에서는 값·개발 전용 파일·개발용 글자를 찾음 (검사기 정상)' : 'control 실패: 개발용 번들에서도 못 찾음 — 검사기를 믿으면 안 됨');
  process.exit(leaked ? 0 : 1);
}
console.log(leaked ? 'check:secrets 실패 — 배포 번들에 테스트 계정 값·변수 이름·개발용 글자 또는 개발 전용 파일이 있음 (위 목록)' : 'check:secrets 통과 — 배포 번들(웹·안드로이드)에 테스트 계정 값·변수 이름·mock·가짜 세션·개발용 글자 없음');
process.exit(leaked ? 1 : 0);
