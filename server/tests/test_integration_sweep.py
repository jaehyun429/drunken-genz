"""질문 sweep 의 기간 제한과 끄기 (12/27). 로컬 DB 가 있을 때만.
   DATABASE_URL=... pytest tests/test_integration_sweep.py"""
import os, uuid, asyncio
from datetime import timedelta
import pytest, asyncpg

DB = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:54329/genz")


def _reachable() -> bool:
    try:
        async def ping():
            c = await asyncpg.connect(DB); await c.close()
        asyncio.run(asyncio.wait_for(ping(), 2)); return True
    except Exception:
        return False


pytestmark = pytest.mark.skipif(not _reachable(), reason="로컬 DB 없음")


async def _seed(uid, age: timedelta):
    conn = await asyncpg.connect(DB)
    await conn.execute("insert into auth.users (id) values ($1) on conflict do nothing", uid)
    eid = await conn.fetchval(
        "insert into experience (user_id, activity_name, genre, role, period_start, did_chips, created_at) "
        "values ($1, 'sweep 시험', '기타', '담당', '2026-01', '{정리}', now() - $2::interval) returning id", uid, age)
    await conn.close()
    return eid


async def _has_batch(eid) -> bool:
    conn = await asyncpg.connect(DB)
    try:
        return bool(await conn.fetchval("select 1 from question_batch where experience_id = $1", eid))
    finally:
        await conn.close()


async def _sweep_all(qs) -> None:
    from app import db
    await db.connect()
    try:
        for _ in range(200):          # 로컬 DB 에 남은 다른 테스트 기록까지 한 번에 20개씩 다 치운다
            if not await qs.sweep_missing_question_batches():
                break
    finally:
        await db.close()


@pytest.fixture
def qs(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", DB)
    from app.config import settings; settings.cache_clear()
    import app.questions.sweep as qs
    async def _no_llm(batch_id): return None       # batch 만 만들고 모델은 안 부른다
    monkeypatch.setattr(qs.service, "run_batch", _no_llm)
    yield qs
    settings.cache_clear()


def test_sweep_skips_old_experiences(qs):
    uid = uuid.uuid4()
    recent = asyncio.run(_seed(uid, timedelta(minutes=10)))
    old = asyncio.run(_seed(uid, timedelta(days=4)))
    asyncio.run(_sweep_all(qs))
    assert asyncio.run(_has_batch(recent))
    assert not asyncio.run(_has_batch(old))


def test_sweep_off(qs, monkeypatch):
    monkeypatch.setenv("QUESTION_SWEEP", "false")
    from app.config import settings; settings.cache_clear()
    eid = asyncio.run(_seed(uuid.uuid4(), timedelta(minutes=10)))
    asyncio.run(_sweep_all(qs))
    assert not asyncio.run(_has_batch(eid))
