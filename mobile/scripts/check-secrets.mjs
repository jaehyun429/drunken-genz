// 배포용 번들에 테스트 계정 값이 없는지 검사 (ROADMAP P2-T3, 3겹 막기의 3번째). npm run check:secrets
// 1) .env.local 을 Expo 와 같은 방식으로 읽어 EXPO_PUBLIC_DEV_LOGIN_EMAIL·_PASSWORD 값을 메모리에만 둔다 (출력하지 않음)
// 2) expo export 로 배포용(production, __DEV__=false) 웹·안드로이드 번들을 임시 폴더에 만든다
// 3) 모든 파일의 바이트에서 그 값(UTF-8·UTF-16)과 변수 이름 접두어를 찾는다. 하나라도 있으면 실패 (파일 이름만 보여줌)
// --control: 개발용(--dev) 웹 번들에서는 값이 "찾아져야" 정상 — 검사기가 제대로 찾는지 확인할 때만
import { spawnSync } from 'node:child_process';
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
if (secrets.length === 0) {
  console.log('check:secrets — .env.local 에 테스트 계정 값이 없어 검사할 것이 없음 (통과)');
  process.exit(0);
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

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

const platforms = control ? ['web'] : ['web', 'android'];
const out = mkdtempSync(join(tmpdir(), 'check-secrets-'));
let leaked = false;
try {
  for (const platform of platforms) {
    const dir = join(out, platform);
    const args = ['expo', 'export', '--platform', platform, '--output-dir', dir, ...(control ? ['--dev'] : [])];
    const r = spawnSync('npx', args, { cwd: root, encoding: 'utf8', env: { ...process.env, CI: '1' } });
    if (r.status !== 0) {
      console.error(`check:secrets — ${platform} export 실패 (exit ${r.status})\n${(r.stderr || r.stdout).split('\n').slice(-15).join('\n')}`);
      process.exit(2);
    }
    const list = files(dir);
    let bytes = 0;
    const found = [];
    for (const f of list) {
      const buf = readFileSync(f);
      bytes += buf.length;
      for (const n of needles) if (buf.includes(n.bytes)) found.push(`${relative(dir, f)} ← ${n.label}`);
    }
    const mb = (bytes / 1024 / 1024).toFixed(1);
    console.log(`${platform}${control ? '(개발용)' : '(배포용)'}: 파일 ${list.length}개 · ${mb}MB → ${found.length ? `발견 ${found.length}곳` : '없음'}`);
    for (const line of found) console.log(`  ${line}`);
    if (found.length) leaked = true;
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}

if (control) {
  console.log(leaked ? 'control 통과: 개발용 번들에서는 값을 찾음 (검사기 정상)' : 'control 실패: 개발용 번들에서도 못 찾음 — 검사기를 믿으면 안 됨');
  process.exit(leaked ? 0 : 1);
}
console.log(leaked ? 'check:secrets 실패 — 배포 번들에 테스트 계정 값 또는 변수 이름이 있음 (위 목록)' : 'check:secrets 통과 — 배포 번들(웹·안드로이드)에 테스트 계정 값·변수 이름 없음');
process.exit(leaked ? 1 : 0);
