#!/usr/bin/env bash
# 아이폰 팀원용 Expo Go 서버. npm run start:team  (docs/팀_테스트.md 5장)
# ⚠ 그냥 npx expo start --go --tunnel 로 켜지 않기 — 두 가지가 샌다 (01/02 확인)
#   1) 개발 모드라 팀원 폰이 테스트 계정(하영)으로 자동 로그인됨 → --no-dev (배포와 같은 모드, 늘 진짜 로그인)
#   2) 터널은 공개 주소라 dev=true 번들을 따로 받으면 .env.local 의 테스트 계정이 들어 있음 → metro.team.config.js 가 비움
# Expo SDK 를 올리면 2) 가 여전히 막히는지 다시 확인하기: npm run start:team:check
set -euo pipefail
cd "$(dirname "$0")/.."
export EXPO_OVERRIDE_METRO_CONFIG=metro.team.config.js EXPO_PUBLIC_DEV_SESSION=real
# 환경변수에 있는 값이 .env.local 보다 먼저라, 배포 모드 번들에도 빈 값이 들어간다
export EXPO_PUBLIC_DEV_LOGIN_EMAIL= EXPO_PUBLIC_DEV_LOGIN_PASSWORD= EXPO_PUBLIC_DEV_LOGIN_EMAIL_2= EXPO_PUBLIC_DEV_LOGIN_PASSWORD_2=

if [ "${1:-}" = "--check" ]; then exec node scripts/check-start-team.mjs; fi
exec npx expo start --go --tunnel --no-dev --minify -c "$@"
