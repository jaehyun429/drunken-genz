"""공개 미리보기·확정·내리기·설정·상태, 운영기관, 분야 추천 ①. 로컬 DB 가 있을 때만.
   흐리기 숫자는 DB 전체 공개 기록을 세서, 테스트마다 고유 활동(tok)을 만들어 다른 데이터와 안 섞이게 한다."""
import asyncio
import uuid

import asyncpg
import pytest
from fastapi.testclient import TestClient
from test_integration_record_db import DB, _reachable

pytestmark = pytest.mark.skipif(not _reachable(), reason="로컬 DB 없음")


def run(coro):
    return asyncio.run(coro)


async def _q(sql, *args, fetch="fetchval"):
    conn = await asyncpg.connect(DB)
    try:
        return await getattr(conn, fetch)(sql, *args)
    finally:
        await conn.close()


_made: list[uuid.UUID] = []


def _user():
    uid = uuid.uuid4()
    run(_q("insert into auth.users (id) values ($1)", uid, fetch="execute"))
    _made.append(uid)
    return uid


@pytest.fixture(autouse=True)
def _cleanup():
    """여기서 공개한 카드를 지운다. 남기면 DB 에 임베딩 없는 공개 카드가 쌓여서 재현 sweep 테스트(한 번에 50개)가 자기 카드를 못 집음."""
    yield
    run(_q("delete from experience where user_id = any($1::uuid[])", list(_made), fetch="execute"))
    _made.clear()


def _exp(uid, name, role="행사기획팀 팀장", official=None, org=None, period=None, one_liner="줄이 길었다", show_org=True,
         start="2026-03"):
    return run(_q("insert into experience (user_id, activity_name, genre, role, period_start, did_chips, one_liner,"
                  " official_activity_id, official_org_id, official_period, show_org) "
                  "values ($1, $2, '행사 운영', $3, $9, '{부스 운영}', $4, $5, $6, $7, $8) returning id",
                  uid, name, role, one_liner, official, org, period, show_org, start))


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", DB)
    monkeypatch.setenv("AUTH_DEV_BYPASS", "1")
    from app.config import settings; settings.cache_clear()
    from app.main import app
    with TestClient(app) as c:
        yield c


@pytest.fixture
def tok():
    return "zq" + uuid.uuid4().hex[:6]


def h(me):
    return {"Authorization": f"Bearer dev:{me}"}


def _publish(client, me, eid, decisions=None, **kw):
    p = client.post("/v1/publish/preview", json={"experience_id": str(eid)}, headers=h(me))
    assert p.status_code == 200, p.text
    r = client.post("/v1/publish/confirm", headers=h(me), json={
        "experience_id": str(eid), "preview_hash": p.json()["preview_hash"], "mask_decisions": decisions or {}, **kw})
    assert r.status_code == 200, r.text
    return p.json(), r.json()


def test_preview_writes_nothing_confirm_publishes_and_stale_is_caught(client, tok):
    me, other = _user(), _user()
    eid = _exp(me, f"축제 {tok}", period=13, one_liner="문의 010-1234-5678")
    before = run(_q("select updated_at from experience where id = $1", eid))
    p = client.post("/v1/publish/preview", json={"experience_id": str(eid)}, headers=h(me)).json()
    assert run(_q("select visibility from experience where id = $1", eid)) == "private"           # DB 안 바뀜
    assert {"field": "official_period", "original": "13기", "suggested": None, "reason": "기수"} in p["mask_suggestions"]
    assert p["pii_warnings"] == [{"field": "one_liner", "pattern": "phone"}]
    assert p["preview"]["role"] == "행사 운영 담당" and p["preview"]["blurred"]                     # 같은 역할 1명 → 넓힘

    # 남의 경험은 없는 것처럼
    assert client.post("/v1/publish/preview", json={"experience_id": str(eid)}, headers=h(other)).status_code == 404

    # 미리보기 뒤에 원본을 고치면 확정이 막히고 새 미리보기를 돌려줌
    run(_q("update experience set one_liner = '고침' where id = $1", eid, fetch="execute"))
    r = client.post("/v1/publish/confirm", headers=h(me), json={"experience_id": str(eid), "preview_hash": p["preview_hash"]})
    assert r.status_code == 409 and r.json()["error"]["code"] == "PUBLISH_PREVIEW_STALE"
    assert r.json()["error"]["details"]["pii_warnings"] == []

    _, done = _publish(client, me, eid, {"official_period": "accept"}, accept_questions=False)
    row = run(_q("select visibility, published_snapshot, masked, accept_questions, updated_at from experience where id = $1",
                 eid, fetch="fetchrow"))
    assert done["visibility"] == "anonymous" and row["visibility"] == "anonymous" and row["accept_questions"] is False
    assert '"official_period": null' in row["published_snapshot"] and '"official_period"' in row["masked"]
    assert row["updated_at"] != before   # 원본 고친 것 때문. 공개 자체는 updated_at 을 안 올림 (아래 상태 테스트)


def test_profile_visibility_needs_school_verification(client, tok):
    me = _user()
    eid = _exp(me, f"축제 {tok}")
    r = client.post("/v1/publish/preview", json={"experience_id": str(eid), "visibility": "profile"}, headers=h(me))
    assert r.status_code == 403 and r.json()["error"]["code"] == "PROFILE_VERIFICATION_REQUIRED"


def test_status_settings_unpublish(client, tok):
    me = _user()
    eid = _exp(me, f"축제 {tok}")
    _publish(client, me, eid)
    up = run(_q("select updated_at from experience where id = $1", eid))
    s = client.get(f"/v1/publish/status/{eid}", headers=h(me)).json()
    assert s["visibility"] == "anonymous" and s["changed_since_publish"] is False

    run(_q("update experience set one_liner = '나중에 고침' where id = $1", eid, fetch="execute"))
    assert client.get(f"/v1/publish/status/{eid}", headers=h(me)).json()["changed_since_publish"] is True

    r = client.post("/v1/publish/settings", json={"experience_id": str(eid), "accept_questions": False}, headers=h(me))
    assert r.json()["accept_questions"] is False
    assert run(_q("select updated_at from experience where id = $1", eid)) != up   # 위에서 고친 것 때문
    up2 = run(_q("select updated_at from experience where id = $1", eid))

    assert client.post("/v1/publish/unpublish", json={"experience_id": str(eid)}, headers=h(me)).json()["visibility"] == "private"
    assert run(_q("select count(*) from experience_public where experience_id = $1", eid)) == 0
    assert run(_q("select updated_at from experience where id = $1", eid)) == up2   # 공개 칸만 바뀌면 버전 그대로
    r = client.post("/v1/publish/settings", json={"experience_id": str(eid), "accept_questions": True}, headers=h(me))
    assert r.status_code == 404                                                       # 비공개 카드는 설정 없음


def test_org_label_blurs_and_unblurs_with_counts(client, tok):
    aid = run(_q("insert into official_activity (name, status) values ($1, 'verified') returning id", f"예비창업패키지 {tok}"))
    org = run(_q("insert into official_activity_org (activity_id, name) values ($1, '수원대학교') returning id", aid))
    other_aid = run(_q("insert into official_activity (name, status) values ($1, 'verified') returning id", f"다른 {tok}"))

    me = _user()
    items = client.get("/v1/activities/search", params={"q": f"예비창업패키지{tok}"}, headers=h(me)).json()["items"]
    assert items[0]["has_orgs"] is True
    assert client.get(f"/v1/activities/{aid}/orgs", headers=h(me)).json()["items"] == [{"id": str(org), "name": "수원대학교"}]
    assert client.get(f"/v1/activities/{other_aid}/orgs", headers=h(me)).json()["items"] == []
    with pytest.raises(asyncpg.ForeignKeyViolationError):    # 다른 활동의 운영기관은 못 고름
        _exp(me, "남의 기관", official=other_aid, org=org)

    # 2020년 3개 + 2021년 4개 = 기관 7개 (지은 예시)
    owners = [_user() for _ in range(7)]
    ids = [_exp(u, f"Pre-WoW {tok}", official=aid, org=org, start=f"{y}-03")
           for u, y in zip(owners, [2020] * 3 + [2021] * 4)]
    for eid, u in zip(ids, owners):
        _publish(client, u, eid)
    viewer = _user()
    rows = run(_q("select published_snapshot, blur_counts from experience_public where experience_id = $1", ids[0], fetch="fetchrow"))
    assert '"Pre-WoW' not in rows["published_snapshot"]          # 자유 입력 활동명은 남에게 안 감
    from app.cards.public import fetch_public_rows, to_public_card

    async def card(eid):
        conn = await asyncpg.connect(DB)
        try:
            import json
            await conn.set_type_codec("jsonb", encoder=json.dumps, decoder=json.loads, schema="pg_catalog")
            return to_public_card((await fetch_public_rows(conn, [eid], viewer))[eid], viewer)
        finally:
            await conn.close()

    c = run(card(ids[0]))
    assert c["activity_name"] == f"예비창업패키지 {tok}"
    assert c["official_activity"]["org"] == "수원대학교" and c["period_hidden"] and c["role"] == "행사기획팀 팀장"

    # 기록이 지워져 기관 전체가 5개 아래로 → 학교명도 다시 숨김
    run(_q("delete from experience where id = any($1::uuid[])", ids[4:], fetch="execute"))
    assert run(card(ids[0]))["official_activity"]["org"] is None

    # 학교명 숨김을 고르면 스냅샷에 기관이 안 들어감
    hid = _exp(me, f"Pre {tok}", official=aid, org=org, show_org=False)
    p = client.post("/v1/publish/preview", json={"experience_id": str(hid)}, headers=h(me)).json()
    assert p["preview"]["official_activity"]["org"] is None and p["preview"]["period_hidden"] is False


def test_suggest_genre_from_official(client, tok):
    me = _user()
    aid = run(_q("insert into official_activity (name, status, genre, type) values ($1, 'verified', '개발·IT', '동아리·학회') "
                 "returning id", f"멋사 {tok}"))
    r = client.post("/v1/activities/suggest-genre", json={"official_activity_id": str(aid)}, headers=h(me)).json()
    assert r == {"genre": "개발·IT", "type": "동아리·학회", "source": "official"}


def test_pii_check(client):
    r = client.post("/v1/pii-check", json={"text": "메일 a@b.co"}, headers=h(_user())).json()
    assert r == {"found": [{"type": "email", "span": [3, 9]}]}
