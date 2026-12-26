#!/usr/bin/env bash
# Supabase DB 타입 다시 뽑기 → src/types/supabase.ts (ROADMAP P2-T1). npm run gen:types:supabase
# 읽기만 하는 명령(gen types) 하나만 쓴다. db push·migration·reset·link 는 여기 넣지 않는다 (루트 CLAUDE.md 3장)
# 먼저 할 것: 팀 Supabase 프로젝트 초대 수락 + 자기 터미널에서 `npx supabase login` 한 번 (토큰은 맥 키체인)
# 프로젝트는 .env.local 의 EXPO_PUBLIC_SUPABASE_URL 에서 읽는다 (값은 출력하지 않음)
set -euo pipefail
cd "$(dirname "$0")/.."

SUPABASE_CLI_VERSION=3.8.0   # 버전을 고정해 사람마다 결과가 달라지지 않게
OUT=src/types/supabase.ts

ref=$(node -e "
require('@expo/env').load(process.cwd(), { silent: true });
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
if (!url) { console.error('EXPO_PUBLIC_SUPABASE_URL 이 비어 있음 (.env.local)'); process.exit(1); }
process.stdout.write(new URL(url).hostname.split('.')[0]);
")

tmp=$(mktemp)
# CLI 가 실행한 폴더에 supabase/.temp/(연결된 프로젝트 기록 등)를 남긴다 → 빈 임시 폴더에서 돌리고 지운다
workdir=$(mktemp -d)
trap 'rm -f "$tmp"; rm -rf "$workdir"' EXIT
(cd "$workdir" && npx -y "supabase@${SUPABASE_CLI_VERSION}" gen types typescript --project-id "$ref" --schema public) > "$tmp"
mkdir -p "$(dirname "$OUT")"
{
  echo "// 자동 생성 — 손으로 고치지 않는다. 다시 뽑기: npm run gen:types:supabase (supabase CLI ${SUPABASE_CLI_VERSION}, public 스키마)"
  cat "$tmp"
} > "$OUT"
echo "생성: $OUT ($(wc -l < "$OUT" | tr -d ' ')줄)"
