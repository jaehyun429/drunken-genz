"""활동 페이지·활동 담기·담은 활동 알림 (재현, 기능명세서 19장 ACT-01·ACT-01a, POL-28). 로컬 Postgres 가 있을 때만."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import pytest

from test_integration_embedding import _reachable
from test_integration_related import env, run, _sql   # noqa: F401  (env 는 fixture)
from test_integration_search import activity, card, h, tok, user

pytestmark = pytest.mark.skipif(not _reachable(), reason="로컬 DB 없음")

NINE = datetime(2027, 1, 12, 9, 10, tzinfo=ZoneInfo("Asia/Seoul"))


def page(client, me, aid, **params):
    r = client.get(f"/v1/activities/{aid}/page", headers=h(me), params=params)
    assert r.status_code == 200, r.text
    return r.json()


def test_page_shows_info_two_reviews_two_qa_and_pages_by_group(env):
    client, _ = env
    t = tok(); me = user(); asker = user()
    aid = activity(f"창업캠프{t}")
    cards = [card(activity_name=f"창업캠프{t}", official=aid)[0] for _ in range(5)]
    card(activity_name=f"창업캠프{t}", official=aid, uid=me)                         # 내 카드: 세기만 하고 후기에는 안 나옴
    card(activity_name=f"창업캠프{t}", official=aid, visibility="private")           # 비공개: 안 셈
    ins = "insert into qa (experience_id, asker_id, question, answer) values ($1,$2,$3,$4) returning id"
    waiting = run(_sql(ins, cards[0], asker, "준비는 얼마나 걸렸나요? 궁금해요", None, fetch="val"))
    answered = run(_sql(ins, cards[1], asker, "팀은 어떻게 꾸렸나요? 궁금해요", "학교 게시판에서 구했어요", fetch="val"))
    third = run(_sql(ins, cards[2], me, "비용이 들었나요? 궁금합니다", None, fetch="val"))
    got = page(client, me, aid)
    assert got["activity"] == {"id": str(aid), "name": f"창업캠프{t}", "organizer": "주최", "genre": "경영·마케팅", "type": None,
                               "experience_count": 6}
    assert got["few"] is False and got["saved"] is False and got["notify"] is False
    assert got["reviews"]["total"] == 5 and got["reviews"]["next_cursor"] is None
    assert [c["experience_id"] for c in got["reviews"]["items"]] == [str(cards[4]), str(cards[3])], "최신 공개 순으로 2개"
    assert got["qa"]["total"] == 3 and [q["id"] for q in got["qa"]["items"]] == [str(answered), str(third)], "답변 있는 것 먼저"
    assert got["qa"]["items"][0]["experience_id"] == str(cards[1]) and "asker_id" not in got["qa"]["items"][0]
    assert got["qa"]["items"][1]["is_mine"] is True
    more = page(client, me, aid, group="reviews")
    assert more["qa"] is None and len(more["reviews"]["items"]) == 5
    assert len(page(client, me, aid, group="qa")["qa"]["items"]) == 3 and str(waiting) in [q["id"] for q in page(client, me, aid, group="qa")["qa"]["items"]]


def test_page_hides_blocked_people_and_reported_questions_and_unknown_activity(env):
    client, _ = env
    t = tok(); me = user(); asker = user()
    aid = activity(f"봉사단{t}")
    e1, owner1 = card(activity_name=f"봉사단{t}", official=aid)
    e2, owner2 = card(activity_name=f"봉사단{t}", official=aid)
    ins = "insert into qa (experience_id, asker_id, question, answer) values ($1,$2,$3,$4) returning id"
    q1 = run(_sql(ins, e1, asker, "첫 카드에 남긴 질문이에요 궁금", None, fetch="val"))
    q2 = run(_sql(ins, e2, asker, "둘째 카드에 남긴 질문이에요 궁금", None, fetch="val"))
    got = page(client, me, aid)
    assert got["few"] is True and got["activity"]["experience_count"] is None, "5개 미만이면 숫자를 안 준다"
    assert got["reviews"]["total"] == 2 and got["qa"]["total"] == 2
    run(_sql("insert into block (user_id, blocked_id) values ($1,$2)", me, owner1))
    run(_sql("insert into report (reporter_id, qa_id, target, writer_id, content, reason) values ($1,$2,'question',$3,'글','홍보·광고')",
             me, q2, asker))
    got = page(client, me, aid)
    assert [c["experience_id"] for c in got["reviews"]["items"]] == [str(e2)] and got["qa"]["items"] == [], (q1, q2)
    pending = activity(f"검수전{t}", status="pending")
    for bad in (pending, "00000000-0000-0000-0000-000000000000"):
        assert client.get(f"/v1/activities/{bad}/page", headers=h(me)).status_code == 404
    assert client.get(f"/v1/activities/{aid}/page", headers=h(me), params={"group": "x"}).status_code == 400


def test_save_unsave_and_saved_list(env):
    client, _ = env
    t = tok(); me = user()
    a1, a2 = activity(f"가{t}"), activity(f"나{t}")
    put = lambda aid, **body: client.put(f"/v1/activities/{aid}/save", headers=h(me), json=body or None)
    assert put(a1).json() == {"activity_id": str(a1), "saved": True, "notify": False}
    assert put(a1, notify=True).json()["notify"] is True, "다시 보내면 알림만 바뀐다"
    assert put(a2).status_code == 200
    got = page(client, me, a1)
    assert got["saved"] is True and got["notify"] is True
    items = client.get("/v1/activities/saved", headers=h(me)).json()["items"]
    assert [(i["id"], i["notify"]) for i in items] == [(str(a2), False), (str(a1), True)], "최근에 담은 순"
    assert items[0]["name"] == f"나{t}" and items[0]["experience_count"] is None
    assert client.delete(f"/v1/activities/{a1}/save", headers=h(me)).json() == {"activity_id": str(a1), "saved": False, "notify": False}
    assert [i["id"] for i in client.get("/v1/activities/saved", headers=h(me)).json()["items"]] == [str(a2)]
    assert put("00000000-0000-0000-0000-000000000000").status_code == 404


def test_save_limit(env, monkeypatch):
    client, _ = env
    from app.activity_page import service
    monkeypatch.setattr(service, "ACTIVITY_SAVE_MAX", 2)
    t = tok(); me = user()
    acts = [activity(f"{c}{t}") for c in "가나다"]
    put = lambda aid: client.put(f"/v1/activities/{aid}/save", headers=h(me))
    assert put(acts[0]).status_code == 200 and put(acts[1]).status_code == 200
    r = put(acts[2])
    assert r.status_code == 429 and r.json()["error"]["code"] == "ACTIVITY_SAVE_LIMIT" and r.json()["error"]["details"] == {"limit": 2}
    assert put(acts[1]).status_code == 200, "이미 담은 것은 한도에 걸리지 않는다"


def test_saved_activity_gets_one_notification_at_nine_for_new_cards(env):
    client, _ = env
    from app.notifications import service
    t = tok(); me = user(); quiet = user()
    aid = activity(f"해커톤{t}")
    card(activity_name=f"해커톤{t}", official=aid)                                  # 담기 전에 있던 카드는 안 알린다
    client.put(f"/v1/activities/{aid}/save", headers=h(me), json={"notify": True})
    client.put(f"/v1/activities/{aid}/save", headers=h(quiet))                     # 알림 안 켠 사람
    job = lambda now: client.portal.call(lambda: service.daily_saved_activity(now))
    notes = lambda uid: run(_sql("select count, payload from notification where user_id = $1 and type = 'activity_new'", uid, fetch="all"))
    job(NINE)
    assert notes(me) == [], "새 카드가 없으면 안 만든다"
    card(activity_name=f"해커톤{t}", official=aid); card(activity_name=f"해커톤{t}", official=aid)
    card(activity_name=f"해커톤{t}", official=aid, uid=me)                          # 내 카드는 안 센다
    later = datetime.now(ZoneInfo("Asia/Seoul")).replace(hour=9, minute=5) + timedelta(days=1)
    job(later.replace(hour=8))
    assert notes(me) == [], "9시대가 아니면 안 만든다"
    job(later)
    [n] = notes(me)
    import json
    assert n["count"] == 2 and json.loads(n["payload"]) == {"activity_id": str(aid), "activity_name": f"해커톤{t}"}
    assert notes(quiet) == []
    job(later + timedelta(minutes=1)); job(later + timedelta(days=1))
    assert len(notes(me)) == 1, "알린 카드는 다시 알리지 않는다"


def test_card_owner_sees_only_the_number_of_helpful_reactions(env):
    client, _ = env
    t = tok()
    eid, owner = card(activity_name=f"축제{t}")
    for chip in ("도움이 됐어요", "도움이 됐어요", "관련성이 부족해요"):
        r = client.post("/v1/reactions", headers=h(user()), json={"experience_id": str(eid), "chip": chip, "note": "한 줄"})
        assert r.status_code == 200, r.text
    mine = client.get(f"/v1/cards/{eid}", headers=h(owner)).json()
    assert mine["helpful_reactions"] == 2 and mine["my_reaction"] is None
    assert "한 줄" not in str(mine), "누가 남겼는지와 한 줄은 작성자에게 안 간다"
    assert client.get(f"/v1/cards/{eid}", headers=h(user())).json()["helpful_reactions"] is None
