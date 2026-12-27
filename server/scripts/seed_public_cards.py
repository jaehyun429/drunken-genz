"""테스트용 공개 카드 넣기 (12/27 하영님 요청: 관련 경험을 앱에서 보려면 남의 공개 카드가 있어야 함).
   scripts/seed_public_cards.json 의 지어낸 기록 20개를 한 계정에 넣고, 앱과 같은 공개 흐름
   (POST /publish/preview → /publish/confirm)으로 익명 공개한다. 스냅샷·가림·공개 웹훅이 실제와 같게 생긴다.
   임베딩은 이 스크립트가 만들지 않는다. 공개 웹훅이나 떠 있는 서버의 주기 점검이 채운다.

   쓰는 법 (server/ 에서. DATABASE_URL 은 환경변수나 .env):
     .venv/bin/python -m scripts.seed_public_cards --user <계정 uuid>            # 넣고 공개
     .venv/bin/python -m scripts.seed_public_cards --user <계정 uuid> --delete   # 넣은 것만 지움
   기록 id 가 파일에 고정돼 있어 다시 돌려도 중복이 안 생기고, 지울 때 이 20개만 지운다.
   기록을 넣으면 질문 생성도 돈다 (웹훅·주기 점검). 기록 하나에 LLM 한두 번.
   팀이 쓴 카드 20장(CLAUDE.md 13장)이 들어오면 --delete 로 치운다."""
from __future__ import annotations
import argparse
import asyncio
import json
import os
import pathlib
import uuid
from urllib.parse import urlsplit

DATA = pathlib.Path(__file__).with_name("seed_public_cards.json")
COLS = ("id", "status", "activity_name", "genre", "type", "role", "period_start", "period_end", "place", "did_chips",
        "did_notes", "conditions", "situation_chips", "situation_notes", "emotion_chips", "one_liner")


async def main(user: uuid.UUID, delete: bool):
    os.environ["AUTH_DEV_BYPASS"] = "1"      # 이 프로세스 안에서만. 떠 있는 서버 설정은 안 건드린다
    import httpx
    from app import db
    from app.config import settings
    from app.main import app

    cards = json.loads(DATA.read_text())
    ids = [uuid.UUID(c["id"]) for c in cards]
    print("DB:", urlsplit(settings().database_url).hostname, "/ 계정:", user)
    pool = await db.connect()
    try:
        async with pool.acquire() as conn:
            if delete:
                print(await conn.execute("delete from experience where id = any($1) and user_id = $2", ids, user))
                return
            for c in cards:
                await conn.execute(
                    f"insert into experience (user_id, {', '.join(COLS)}) "
                    f"values ($1, {', '.join(f'${i}' for i in range(2, len(COLS) + 2))}) on conflict (id) do nothing",
                    user, uuid.UUID(c["id"]), *[c[k] for k in COLS[1:]])
        # lifespan 을 안 타서 주기 점검(sweep)은 안 돈다. 공개 API 만 빌려 쓴다
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://seed",
                                     headers={"Authorization": f"Bearer dev:{user}"}) as http:
            done = 0
            for c in cards:
                async with pool.acquire() as conn:
                    if await conn.fetchval("select visibility <> 'private' from experience where id = $1", uuid.UUID(c["id"])):
                        continue
                body = {"experience_id": c["id"], "visibility": "anonymous"}
                pre = await http.post("/v1/publish/preview", json=body)
                pre.raise_for_status()
                p = pre.json()
                if p["mask_suggestions"] or p["pii_warnings"]:
                    print("  가림 제안·연락처 경고:", c["activity_name"], p["mask_suggestions"], p["pii_warnings"])
                r = await http.post("/v1/publish/confirm", json=body | {"preview_hash": p["preview_hash"]})
                r.raise_for_status()
                done += 1
            print(f"공개 {done}개 (이미 공개돼 있던 것 {len(cards) - done}개)")
    finally:
        await db.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--user", type=uuid.UUID, required=True, help="카드를 가질 계정 (auth.users 에 있어야 함)")
    ap.add_argument("--delete", action="store_true", help="이 스크립트가 넣은 기록만 지운다")
    a = ap.parse_args()
    asyncio.run(main(a.user, a.delete))
