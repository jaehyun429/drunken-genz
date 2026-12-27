"""카드 Q&A (소윤, db/008·app/qa). 로컬 Postgres 가 있을 때만.
   응답 모양은 conftest 가 CardQa·QaCurious·QaDeleted 로 자동 검사한다."""
import json
import uuid

import pytest

from test_integration_embedding import _reachable
from test_integration_related import env, run, _sql, card   # noqa: F401  (env 는 fixture)

pytestmark = pytest.mark.skipif(not _reachable(), reason="로컬 DB 없음")

Q = "근무 시간표는 몇 명 기준으로 짰나요?"          # 10자 이상


def tok():
    return uuid.uuid4().hex[:8]


def user():
    uid = uuid.uuid4()
    run(_sql("insert into auth.users (id) values ($1)", uid))
    return uid


def h(uid):
    return {"Authorization": f"Bearer dev:{uid}"}


def ask(client, me, eid, text=Q):
    return client.post("/v1/qa", json={"experience_id": str(eid), "question": text}, headers=h(me))


def detail_qa(client, me, eid):
    r = client.get(f"/v1/cards/{eid}", headers=h(me))
    assert r.status_code == 200, r.text
    return r.json()["qa"]


def notes(uid, kind):
    rows = run(_sql("select payload from notification where user_id = $1 and type = $2", uid, kind, fetch="all"))
    return [{"payload": json.loads(r["payload"])} for r in rows]


def test_ask_shows_in_card_detail_anonymously(env):
    client, _ = env
    eid, owner = card(tok())
    me = user()
    r = ask(client, me, eid, "  " + Q + "  ")
    assert r.status_code == 200, r.text
    q = r.json()
    assert q["question"] == Q and q["status"] == "waiting" and q["is_mine"] and q["answer"] is None
    assert q["curious_count"] == 0 and q["i_curious"] is False and q["answer_edited"] is False
    assert "asker_id" not in q and q["asker_nickname"]

    seen = detail_qa(client, owner, eid)
    assert [x["id"] for x in seen] == [q["id"]] and seen[0]["is_mine"] is False
    assert seen[0]["asker_nickname"] == q["asker_nickname"]
    other, _u = card(tok())                                   # 카드가 달라도 같은 닉네임
    assert ask(client, me, other).json()["asker_nickname"] == q["asker_nickname"]
    assert client.get(f"/v1/cards/{eid}", headers=h(owner)).json()["card"]["qa_count"] == 1


@pytest.mark.parametrize("text,field", [("가" * 9, "question"), ("가" * 501, "question")])
def test_ask_length(env, text, field):
    client, _ = env
    eid, _u = card(tok())
    r = ask(client, user(), eid, text)
    assert r.status_code == 400 and r.json()["error"]["details"] == {"field": field, "min": 10, "max": 500}


def test_ask_rejects_contact_own_card_closed_card_and_blocked(env):
    client, _ = env
    eid, owner = card(tok())
    me = user()
    r = ask(client, me, eid, "연락 주세요 010-1234-5678 부탁해요")
    assert r.status_code == 400 and r.json()["error"]["details"]["pii"][0]["type"] == "phone"

    r = ask(client, owner, eid)
    assert r.status_code == 400 and r.json()["error"]["details"]["field"] == "experience_id"

    run(_sql("update experience set accept_questions = false where id = $1", eid))
    assert ask(client, me, eid).json()["error"]["code"] == "FORBIDDEN"

    open_, owner2 = card(tok())
    run(_sql("insert into block (user_id, blocked_id) values ($1, $2)", owner2, me))   # 상대가 나를 차단
    assert ask(client, me, open_).status_code == 404
    private, _u = card(tok(), visibility="private")
    assert ask(client, me, private).status_code == 404


def test_limits_per_card_and_per_day(env):
    client, _ = env
    a, _u = card(tok())
    b, _u = card(tok())
    me = user()
    for _ in range(3):
        assert ask(client, me, a).status_code == 200
    r = ask(client, me, a)
    assert r.status_code == 429 and r.json()["error"] == {"code": "QA_PER_CARD_LIMIT", "message": r.json()["error"]["message"],
                                                          "details": {"limit": 3}}
    for _ in range(2):
        assert ask(client, me, b).status_code == 200
    r = ask(client, me, b)
    assert r.status_code == 429 and r.json()["error"]["code"] == "QA_DAILY_LIMIT"


def test_edit_and_delete_only_by_asker_before_answer(env):
    client, _ = env
    eid, owner = card(tok())
    me, stranger = user(), user()
    qid = ask(client, me, eid).json()["id"]
    new = "인원은 몇 명이었고 몇 시간씩 했나요?"
    assert client.patch(f"/v1/qa/{qid}", json={"question": new}, headers=h(stranger)).status_code == 404
    assert client.patch(f"/v1/qa/{qid}", json={"question": new}, headers=h(owner)).status_code == 404
    r = client.patch(f"/v1/qa/{qid}", json={"question": new}, headers=h(me))
    assert r.status_code == 200 and r.json()["question"] == new

    assert client.post(f"/v1/qa/{qid}/answer", json={"answer": "다섯 명이었어요"}, headers=h(owner)).status_code == 200
    assert client.patch(f"/v1/qa/{qid}", json={"question": new + "?"}, headers=h(me)).json()["error"]["code"] == "FORBIDDEN"
    assert client.delete(f"/v1/qa/{qid}", headers=h(me)).json()["error"]["code"] == "FORBIDDEN"

    qid2 = ask(client, me, eid).json()["id"]
    r = client.delete(f"/v1/qa/{qid2}", headers=h(me))
    assert r.status_code == 200 and r.json() == {"id": qid2, "deleted": True}
    assert [x["id"] for x in detail_qa(client, owner, eid)] == [qid]


def test_answer_edit_delete_and_notifications(env):
    client, _ = env
    eid, owner = card(tok())
    asker, fan, other = user(), user(), user()
    qid = ask(client, asker, eid).json()["id"]
    assert len(notes(owner, "new_question")) == 1                         # 새 질문 → 카드 주인
    assert client.post(f"/v1/qa/{qid}/curious", headers=h(fan)).status_code == 200

    assert client.post(f"/v1/qa/{qid}/answer", json={"answer": "다섯 명"}, headers=h(other)).status_code == 404
    assert client.post(f"/v1/qa/{qid}/answer", json={"answer": " "}, headers=h(owner)).status_code == 400
    r = client.post(f"/v1/qa/{qid}/answer", json={"answer": "메일 a@b.co 로 주세요"}, headers=h(owner))
    assert r.json()["error"]["details"]["pii"][0]["type"] == "email"

    a = client.post(f"/v1/qa/{qid}/answer", json={"answer": "다섯 명 기준이었어요"}, headers=h(owner)).json()
    assert a["status"] == "answered" and a["answered_at"] and a["answer_edited"] is False
    assert [n["payload"]["qa_id"] for n in notes(asker, "answer")] == [qid]   # 질문자
    assert [n["payload"]["qa_id"] for n in notes(fan, "answer")] == [qid]     # 나도 궁금해요 누른 사람
    assert notes(owner, "answer") == []

    e = client.post(f"/v1/qa/{qid}/answer", json={"answer": "여섯 명이었어요"}, headers=h(owner)).json()
    assert e["answer"] == "여섯 명이었어요" and e["answer_edited"] is True and e["answered_at"] == a["answered_at"]
    assert len(notes(asker, "answer")) == 1 and len(notes(fan, "answer")) == 1   # 수정은 다시 안 알림

    d = client.delete(f"/v1/qa/{qid}/answer", headers=h(owner)).json()
    assert d["status"] == "waiting" and d["answer"] is None and d["answered_at"] is None and d["answer_edited"] is False
    assert d["curious_count"] == 1                                        # 궁금해요는 남음
    assert client.delete(f"/v1/qa/{qid}/answer", headers=h(asker)).status_code == 404


def test_curious_toggle_rules_and_order(env):
    client, _ = env
    eid, owner = card(tok())
    a, b, fan1, fan2 = user(), user(), user(), user()
    old = ask(client, a, eid).json()["id"]
    new = ask(client, b, eid).json()["id"]
    assert [x["id"] for x in detail_qa(client, fan1, eid)] == [new, old]   # 같으면 최신순

    for who in (a, owner):                                                # 내 질문·내 카드엔 못 누름
        r = client.post(f"/v1/qa/{old}/curious", headers=h(who))
        assert r.status_code == 400 and r.json()["error"]["details"]["field"] == "qa_id"
    for _ in range(2):                                                    # 두 번 보내도 1
        r = client.post(f"/v1/qa/{old}/curious", headers=h(fan1)).json()
    assert r == {"qa_id": old, "curious_count": 1, "i_curious": True}
    client.post(f"/v1/qa/{old}/curious", headers=h(fan2))

    seen = detail_qa(client, fan1, eid)
    assert [x["id"] for x in seen] == [old, new]                          # 많은 순
    assert seen[0]["curious_count"] == 2 and seen[0]["i_curious"] is True and seen[1]["i_curious"] is False

    # 카드 주인: 답변 기다리는 질문 먼저
    client.post(f"/v1/qa/{old}/answer", json={"answer": "답했어요"}, headers=h(owner))
    assert [x["id"] for x in detail_qa(client, owner, eid)] == [new, old]
    assert [x["id"] for x in detail_qa(client, fan1, eid)] == [old, new]

    r = client.delete(f"/v1/qa/{old}/curious", headers=h(fan1)).json()
    assert r == {"qa_id": old, "curious_count": 1, "i_curious": False}


def test_blocked_asker_is_hidden_and_cannot_be_touched(env):
    client, _ = env
    eid, owner = card(tok())
    asker, viewer = user(), user()
    qid = ask(client, asker, eid).json()["id"]
    run(_sql("insert into block (user_id, blocked_id) values ($1, $2)", viewer, asker))
    assert detail_qa(client, viewer, eid) == []
    assert client.post(f"/v1/qa/{qid}/curious", headers=h(viewer)).status_code == 404
    assert [x["id"] for x in detail_qa(client, owner, eid)] == [qid]      # 차단과 상관없는 사람은 그대로
    assert client.post(f"/v1/qa/{uuid.uuid4()}/curious", headers=h(viewer)).status_code == 404
