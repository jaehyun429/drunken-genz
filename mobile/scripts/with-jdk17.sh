#!/usr/bin/env bash
# 이 프로젝트의 안드로이드 빌드만 JDK 17 로 돌린다 (React Native 요구). 전역 java·JAVA_HOME 은 건드리지 않는다
# 쓰는 법: bash scripts/with-jdk17.sh <명령...>   (npm run android:build 가 부름)
# JDK 17 설치: brew install openjdk@17 (비밀번호 필요 없음). 다른 곳에 있으면 JAVA_HOME_17 로 알려준다
set -euo pipefail

is_jdk17() { # $1 = JAVA_HOME 후보. 실제 버전을 본다 (/usr/libexec/java_home -v 17 은 17 이 없으면 다른 버전을 돌려줌)
  [ -x "$1/bin/java" ] && "$1/bin/java" -version 2>&1 | head -1 | grep -Eq '"17(\.|")'
}

candidates=(
  "${JAVA_HOME_17:-}"
  "$(/usr/libexec/java_home -v 17 2>/dev/null || true)"
  /opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
  /usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
  /Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home
)
jdk=""
for c in "${candidates[@]}"; do
  if [ -n "$c" ] && is_jdk17 "$c"; then jdk="$c"; break; fi
done
if [ -z "$jdk" ]; then
  echo "JDK 17 을 못 찾았어요. brew install openjdk@17 로 설치하거나 JAVA_HOME_17 에 경로를 넣어 주세요 (ROADMAP P1-T7b)" >&2
  exit 1
fi

export JAVA_HOME="$jdk"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
echo "JDK 17: $JAVA_HOME" >&2
exec "$@"
