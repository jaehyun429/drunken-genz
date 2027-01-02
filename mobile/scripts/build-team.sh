#!/usr/bin/env bash
# 팀 테스트용 APK. npm run android:release:team  (docs/팀_테스트.md 4장)
# ⚠ 팀원 6명에게만. 밖으로 나가는 빌드는 npm run android:release (약관·처리방침 주소 검사 있음)
# 배포용과 다른 것: 정책 주소 검사를 건너뜀 · 시작 화면과 설정에 '팀 테스트 빌드 · 날짜 · 커밋' 표시. 서명은 지금처럼 개발 키
set -euo pipefail
cd "$(dirname "$0")/.."

FLAG=src/constants/teamBuild.ts
APK=android/app/build/outputs/apk/release/app-release.apk

# 표시한 커밋과 내용이 같아야 제보를 추적할 수 있다
if [ -n "$(git status --porcelain -- . ../app-types)" ]; then
  echo "커밋 안 한 변경이 있어요. 커밋한 뒤 다시 실행해 주세요 (표시한 커밋과 내용이 달라짐)" >&2
  exit 1
fi
[ -x android/gradlew ] || { echo "android/ 가 없어요. npx expo prebuild --platform android 먼저" >&2; exit 1; }

hash=$(git rev-parse --short=7 HEAD)
day=$(date +%F)
backup=$(mktemp)
cp "$FLAG" "$backup"
trap 'cp "$backup" "$FLAG"; rm -f "$backup"' EXIT
trap 'exit 130' INT TERM
LABEL="$day · $hash" perl -pi -e 's/^(export const TEAM_BUILD: string \| null = )null;/$1\x27$ENV{LABEL}\x27;/' "$FLAG"
grep -qF "'$day · $hash'" "$FLAG" || { echo "팀 표시를 넣지 못했어요 ($FLAG 모양이 바뀜)" >&2; exit 1; }

npm run check:secrets
bash scripts/with-jdk17.sh android/gradlew -p android assembleRelease

# 만든 APK 안에 표시가 정말 들어갔는지 (옛 번들이 재사용되면 여기서 멈춤)
node scripts/check-team-apk.mjs "$APK" "$day · $hash"

out="android/app/build/outputs/apk/team/drunken-genz-team-$(date +%m%d)-$hash.apk"
mkdir -p "$(dirname "$out")"
cp "$APK" "$out"
rm "$APK" # 팀 표시가 든 APK 를 배포용으로 착각하지 않게 team/ 에만 남긴다
echo "팀 빌드 끝: mobile/$out — 팀원 6명에게만"
