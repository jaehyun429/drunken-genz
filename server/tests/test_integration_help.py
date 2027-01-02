"""도움이 됐어요 = 담기 (기획 23장 POL-36·38, 이슈 #66): 담기·취소·이유·담은 카드·닿은 곳·저녁 6시 알림·후기 순서. 로컬 Postgres 가 있을 때만."""
import json
import pytest

from test_integration_embedding import _reachable
from test_integration_related import env, run, _sql, card   # noqa: F401  (env 는 fixture)
from test_integration_cards import block, h, me_with_role, tok

pytestmark = pytest.mark.skipif(not _reachable(), reason="로컬 DB 없음")

HELP, OFF = "도움이 됐어요", "관련성이 부족해요"
WHY = "바로 해볼 수 있는 방법을 얻었어요"


def viewer():
    return me_with_role("보는 사람")


def saved_count(owner):
    return run(_sql("select count from notification where user_id = $1 and type = 'saved'", owner, fetch="val"))


def test_help_saves_the_card_and_cancel_removes_everything(env):
    client, _ = env
    me = viewer(); eid, owner = card(tok()); other, _ = card(tok())
    url = f"/v1/cards/{eid}/help"

    first = client.put(url, headers=h(me)).json()
    assert first["helped"] is True and first["helped_at"] and first["reason"] is None
    assert client.put(url, headers=h(me)).json()["helped_at"] == first["helped_at"], "다시 보내도 처음 담은 시각 그대로"
    d = client.get(f"/v1/cards/{eid}", headers=h(me)).json()
    assert d["my_reaction"] == HELP and d["helped_at"] and d["my_help_reason"] is None

    def reason(target, **body):
        return client.post(f"/v1/cards/{target}/help/reason", headers=h(me), json=body)
    r = reason(other, chip=WHY)                                   # 안 누른 카드
    assert r.status_code == 400 and r.json()["error"]["details"]["field"] == "help"
    for body, field in (({"chip": "그냥"}, "chip"), ({"chip": "기타"}, "text"), ({"chip": "기타", "text": "가" * 81}, "text")):
        r = reason(eid, **body)
        assert r.status_code == 400 and r.json()["error"]["details"]["field"] == field, r.text
    assert reason(eid, chip=WHY, text="안 쓰는 글").json()["reason"] == {"chip": WHY, "text": None}
    r = reason(eid, chip="기타", text="두 번째")
    assert r.status_code == 409 and r.json()["error"]["code"] == "HELPFUL_ALREADY_SENT"
    assert client.put(url, headers=h(me)).json()["reason"] == {"chip": WHY, "text": None}, "다시 눌러도 이유는 그대로"

    mine = client.get("/v1/cards/helped", headers=h(me)).json()
    assert [(x["card"]["experience_id"], x["reason"]) for x in mine["items"]] == [(str(eid), {"chip": WHY, "text": None})]
    assert mine["next_cursor"] is None
    got = client.get("/v1/reach", headers=h(owner)).json()
    assert got["helped_count"] == 1 and got["question_count"] == 0 and got["frequent"] == []
    assert [(x["experience_id"], x["chip"], x["text"]) for x in got["reasons"]] == [(str(eid), WHY, None)]
    assert "user_id" not in json.dumps(got) and str(me) not in json.dumps(got), "누가 남겼는지는 안 나간다"
    assert client.get("/v1/reach", headers=h(owner), params={"experience_id": str(eid)}).json()["helped_count"] == 1
    assert client.get(f"/v1/cards/{eid}", headers=h(owner)).json()["helpful_reactions"] == 1

    assert client.delete(url, headers=h(me)).json() == {"experience_id": str(eid), "helped": False, "helped_at": None, "reason": None}
    assert client.delete(url, headers=h(me)).status_code == 200, "안 담은 카드를 취소해도 200"
    assert run(_sql("select count(*) from reaction where experience_id = $1", eid, fetch="val")) == 0
    assert client.get("/v1/cards/helped", headers=h(me)).json()["items"] == []
    assert client.get("/v1/reach", headers=h(owner)).json()["helped_count"] == 0
    assert client.put(url, headers=h(me)).json()["reason"] is None, "취소하고 다시 누르면 이유를 새로 남길 수 있다"

    r = client.put(url, headers=h(owner))                          # 내 카드
    assert r.status_code == 400 and r.json()["error"]["details"]["field"] == "experience_id"
    assert client.get("/v1/reach", headers=h(me), params={"experience_id": str(eid)}).status_code == 404, "남의 카드의 닿은 곳"


def test_switching_reaction_drops_the_save_and_old_helpful_counts_as_saved(env):
    client, _ = env
    me = viewer(); eid, _ = card(tok())

    def react(chip):
        return client.post("/v1/reactions", headers=h(me), json={"experience_id": str(eid), "chip": chip})
    assert react(HELP).status_code == 200
    assert [x["card"]["experience_id"] for x in client.get("/v1/cards/helped", headers=h(me)).json()["items"]] == [str(eid)]
    client.post(f"/v1/cards/{eid}/help/reason", headers=h(me), json={"chip": WHY})
    assert react(OFF).status_code == 200
    row = run(_sql("select chip, helped_at, reason_chip from reaction where experience_id = $1", eid, fetch="all"))[0]
    assert (row["chip"], row["helped_at"], row["reason_chip"]) == (OFF, None, None), "바꾸면 담기와 이유가 같이 없어진다"
    assert client.get("/v1/cards/helped", headers=h(me)).json()["items"] == []
    assert client.put(f"/v1/cards/{eid}/help", headers=h(me)).json()["helped"] is True


def test_helped_list_and_reach_hide_private_and_blocked(env):
    client, _ = env
    me = viewer(); t = tok()
    keep, owner = card(f"{t}a"); gone, gone_owner = card(f"{t}b"); blocked, blocked_owner = card(f"{t}c")
    for e in (keep, gone, blocked):
        assert client.put(f"/v1/cards/{e}/help", headers=h(me)).status_code == 200
    run(_sql("update experience set visibility = 'private' where id = $1", gone))
    block(me, blocked_owner)
    ids = [x["card"]["experience_id"] for x in client.get("/v1/cards/helped", headers=h(me)).json()["items"]]
    assert ids == [str(keep)]
    assert client.get("/v1/reach", headers=h(gone_owner)).json()["helped_count"] == 1, "내려간 카드가 받은 것도 내 기록이라 센다"
    assert client.get("/v1/reach", headers=h(blocked_owner)).json()["helped_count"] == 0, "차단 관계인 사람의 것은 안 센다"


def test_saved_notification_counts_people_and_follows_cancels(env):
    client, _ = env
    t = tok(); a, owner = card(f"{t}a"); b, _ = card(f"{t}b", uid=owner)
    people = [viewer() for _ in range(3)]
    for who, eid in zip(people, (a, a, b)):
        client.put(f"/v1/cards/{eid}/help", headers=h(who))
        client.post(f"/v1/cards/{eid}/help/reason", headers=h(who), json={"chip": WHY})
    assert saved_count(owner) == 3, "하루치를 한 건으로, 사람 수"
    assert run(_sql("select count(*) from notification where user_id = $1 and type = 'saved'", owner, fetch="val")) == 1
    got = client.get("/v1/reach", headers=h(owner)).json()
    assert got["helped_count"] == 3 and got["frequent"] == [WHY] and len(got["reasons"]) == 3, "이유 3개부터 자주 언급된 점"
    assert client.get("/v1/reach", headers=h(owner), params={"experience_id": str(b)}).json()["frequent"] == []

    client.delete(f"/v1/cards/{a}/help", headers=h(people[0]))
    assert saved_count(owner) == 2, "취소한 사람은 뺀다"
    client.post("/v1/reactions", headers=h(people[1]), json={"experience_id": str(a), "chip": OFF})
    client.delete(f"/v1/cards/{b}/help", headers=h(people[2]))
    assert saved_count(owner) is None, "아무도 안 남으면 아직 안 보낸 알림은 지운다"


def test_activity_reviews_are_ordered_by_chip_overlap_with_my_records(env):
    client, _ = env
    from test_integration_search import activity, card as acard, user
    t = tok(); aid = activity(f"책축제{t}")
    cards = [acard(activity_name=f"책축제{t}", official=aid)[0] for _ in range(5)]

    def chips(eid, did, sit=(), cond=None):
        run(_sql("update experience set published_snapshot = published_snapshot || $2::jsonb where id = $1", eid,
                 json.dumps({"did_chips": did, "situation_chips": list(sit), "conditions": cond or {}}, ensure_ascii=False)))
    chips(cards[0], [f"안내{t}", f"기획{t}"], [f"시간부족{t}"])                    # 가장 오래된 카드: 내 첫 기록과 3개 겹침
    chips(cards[1], [f"안내{t}"], ["특별한 일 없었어요"], {"규모": "혼자"})          # 내 둘째 기록과 2개 (한 일 + 조건)
    chips(cards[2], [f"안내{t}", f"정산{t}"], (), {"방식": "혼자"})                 # 내 기록 둘에 하나씩 걸치지만 한 기록과는 1개
    for c in cards[3:]:
        chips(c, [f"없는칩{t}"])

    def order(uid):
        r = client.get(f"/v1/activities/{aid}/page", headers=h(uid), params={"group": "reviews"})
        return [c["experience_id"] for c in r.json()["reviews"]["items"]]
    latest = [str(c) for c in reversed(cards)]
    assert order(user()) == latest, "내 기록이 없으면 최신순"
    stranger = user()
    run(_sql("insert into experience (user_id, activity_name, genre, role, period_start, did_chips) "
             "values ($1,'딴 활동','행사 운영','스텝','2026-01',$2)", stranger, [f"딴칩{t}"]))
    assert order(stranger) == latest, "겹치는 칩이 없으면 최신순"
    me = user()
    ins = ("insert into experience (user_id, activity_name, genre, role, period_start, did_chips, situation_chips, conditions) "
           "values ($1,'내 활동','행사 운영','스텝','2026-01',$2,$3,$4::jsonb)")
    run(_sql(ins, me, [f"안내{t}", f"기획{t}"], [f"시간부족{t}", "특별한 일 없었어요"], "{}"))
    run(_sql(ins, me, [f"안내{t}", f"정산{t}x"], [], json.dumps({"규모": "혼자"}, ensure_ascii=False)))
    assert order(me) == [str(cards[0]), str(cards[1]), str(cards[2])] + latest[:2], \
        "내 기록 하나와 가장 많이 겹친 칩 수 순, 같으면 최신순. 조건은 항목까지 같아야 하고 '특별한 일 없었어요'는 안 센다"
