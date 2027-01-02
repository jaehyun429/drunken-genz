// 팀 테스트 빌드 표시 (01/02 하영). 레포에는 늘 null — 값이 있으면 시작 화면과 설정에 '팀 테스트 빌드 · 날짜 · 커밋'이 보인다
// 값은 scripts/build-team.sh 가 빌드하는 동안만 이 파일에 넣고 끝나면 되돌린다. 손으로 바꾸지 않기
//   환경변수로 안 넘기는 이유: Gradle·Metro 캐시가 환경변수 변화를 몰라서 옛 표시가 남거나 배포 빌드로 새어 들어갈 수 있음
// 배포용(npm run android:release)은 null 이 아니면 check:release 에서 멈춘다
export const TEAM_BUILD: string | null = null;
