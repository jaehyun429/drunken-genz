#!/usr/bin/env bash
# 앱(하영)이 쓰는 서버 API 타입을 뽑는다. 서버 코드가 바뀌면 다시 돌린다.
# 쓰는 법 (레포 루트에서): bash server/scripts/gen_app_types.sh
# 결과: app-types/server-api.ts  (openapi-typescript, CLAUDE.md 14장)
# 지금은 요청 모양만 들어 있다. 응답 모양은 서버 코드에 아직 선언하지 않아서 unknown 으로 나온다
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p app-types
spec="$(mktemp -t openapi).json"
(cd server && .venv/bin/python -c "import json; from app.main import app; print(json.dumps(app.openapi(), ensure_ascii=False, indent=2))") > "$spec"
npx -y openapi-typescript@7 "$spec" -o app-types/server-api.ts
rm -f "$spec"
