// APK 안의 자바스크립트 번들에 팀 표시가 있는지. node scripts/check-team-apk.mjs <apk> <표시>  (build-team.sh 가 부름)
import { execFileSync } from 'node:child_process';

const [apk, label] = process.argv.slice(2);
const bundle = execFileSync('unzip', ['-p', apk, 'assets/index.android.bundle'], { maxBuffer: 256 * 1024 * 1024 });
// Hermes 는 ASCII 아닌 글자(·)가 섞이면 UTF-16 으로 넣는다
if (!bundle.includes(Buffer.from(label, 'utf8')) && !bundle.includes(Buffer.from(label, 'utf16le'))) {
  console.error(`APK 에 팀 표시 "${label}" 가 없음 — 나눠 주지 말고 다시 빌드`);
  process.exit(1);
}
console.log(`APK 에 팀 표시 있음: ${label}`);
