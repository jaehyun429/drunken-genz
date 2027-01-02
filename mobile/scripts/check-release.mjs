// 사람에게 나눠 줄 빌드를 만들기 직전 검사. npm run check:release
// src/constants/links.ts 의 약관·처리방침·계정 삭제 주소가 하나라도 비었거나 https 주소가 아니면 실패
//   — 비어 있으면 링크는 숨고 동의 체크만 남아서, 읽을 수 없는 약관에 동의를 받게 된다
// PR CI 에는 넣지 않는다: 주소가 오기 전(J-01)에는 비어 있는 게 정상
import { readFileSync } from 'node:fs';

import ts from 'typescript';

const source = readFileSync(new URL('../src/constants/links.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { LINKS, hasLink } = await import(`data:text/javascript,${encodeURIComponent(js)}`);

const NAMES = { terms: '이용약관', privacy: '개인정보 처리방침', accountDeletion: '계정 삭제 요청' };
const missing = Object.keys(NAMES).filter((k) => !hasLink(LINKS[k] ?? ''));
// 팀 테스트 표시가 남아 있으면 배포용이 아님 (scripts/build-team.sh 가 중간에 강제로 꺼졌을 때)
if (!/TEAM_BUILD: string \| null = null;/.test(readFileSync(new URL('../src/constants/teamBuild.ts', import.meta.url), 'utf8'))) {
  console.error('check:release 실패 — src/constants/teamBuild.ts 에 팀 테스트 표시가 남아 있음. null 로 되돌리기');
  process.exit(1);
}
if (missing.length) {
  console.error(`check:release 실패 — src/constants/links.ts 에 주소가 없거나 https 가 아님: ${missing.map((k) => `${NAMES[k]}(${k})`).join(', ')}`);
  console.error('이 빌드는 테스터에게 나눠 주지 않는다 (docs/출시_일정.md ④, 팀_질문 J-01)');
  process.exit(1);
}
console.log('check:release 통과 — 약관·처리방침·계정 삭제 주소 3개 있음');
