// npm run start:team 이 테스트 계정을 흘리지 않는지. 공개 터널 없이 이 맥에서만 켜서 번들 두 개를 받아 본다 (값은 출력하지 않음)
// npm run start:team:check — start-team.sh 가 같은 환경으로 부른다
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseEnv } from 'node:util';

const PORT = '8098';
const base = `http://localhost:${PORT}`;
const env = parseEnv(readFileSync(new URL('../.env.local', import.meta.url), 'utf8'));
const secrets = Object.entries(env).filter(([k, v]) => k.startsWith('EXPO_PUBLIC_DEV_LOGIN_') && v);
if (!secrets.length) console.log('테스트 계정 값이 .env.local 에 없어 찾을 것이 없음');

const server = spawn('npx', ['expo', 'start', '--go', '--localhost', '--no-dev', '--minify', '-c', '--port', PORT], { stdio: 'ignore', detached: true });
let failed = false;
try {
  let up = false;
  for (let i = 0; i < 40 && !up; i++) {
    await sleep(1000);
    up = await fetch(`${base}/status`).then((r) => r.ok, () => false);
  }
  if (!up) throw new Error('Metro 가 안 켜짐');
  const manifest = await (await fetch(base, { headers: { 'expo-platform': 'ios', accept: 'application/expo+json' } })).json();
  const u = new URL(manifest.launchAsset.url, `${base}/`);
  const phone = `${base}${u.pathname}${u.search}`;
  if (!phone.includes('dev=false')) throw new Error('폰이 받는 번들이 배포 모드가 아님');
  const check = async (name, url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    const text = await r.text();
    const hits = secrets.filter(([, v]) => text.includes(v)).map(([k]) => k);
    if (hits.length) failed = true;
    if (name === '폰이 받는 번들' && !text.includes(env.EXPO_PUBLIC_API_URL)) throw new Error('폰 번들에 서버 주소가 없음');
    console.log(`${name} (${(text.length / 1e6).toFixed(1)}MB): ${hits.length ? `❌ ${hits.join(', ')} 값이 있음` : '✅ 테스트 계정 없음'}`);
  };
  // .env.local 파일 자체를 번들로 달라고 하는 경우. 에러 응답이어도 본문까지 본다
  const checkFile = async (path) => {
    const text = await (await fetch(`${base}/${path}`)).text();
    const hits = secrets.filter(([, v]) => text.includes(v)).map(([k]) => k);
    if (hits.length) failed = true;
    console.log(`/${path.split('?')[0]}: ${hits.length ? `❌ ${hits.join(', ')} 값이 있음` : '✅ 테스트 계정 없음'}`);
  };
  const q = 'platform=ios&dev=true&minify=false&transform.routerRoot=app';
  await Promise.all([checkFile(`.env.local.bundle?${q}`), checkFile(`.env.bundle?${q}`), checkFile(`.env.local?${q}`), checkFile(`.env.local.map?${q}`), checkFile('assets/?unstable_path=.env.local')]);
  await Promise.all([check('폰이 받는 번들', phone), check('따로 요청한 개발용 번들', phone.replace('dev=false', 'dev=true'))]);
} catch (e) {
  failed = true;
  console.error(`확인 실패: ${e.message}`);
} finally {
  process.kill(-server.pid); // 내가 켠 것만
}
process.exit(failed ? 1 : 0);
