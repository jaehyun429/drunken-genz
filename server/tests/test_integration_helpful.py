"""도움이 됐어요 👍 + 이유 (소윤, db/009·POST /qa/{id}/helpful). 답변마다 1인 1회, 수·이유는 카드 주인에게만 (12/27)."""
import pytest

from test_integration_embedding import _reachable
from test_integration_qa import ask, card, detail_qa, env, h, notes, run, _sql, tok, user   # noqa: F401

pytestmark = pytest.mark.skipif(not _reachable(), reason="로컬 DB 없음")

JUDGE = "비슷한 상황에서 어떻게 판단할지 알게 됐어요"


def answered(client):
    """주인 카드 + 답변 달린 질문 하나."""
    eid, owner = card(tok())
    asker = user()
    qid = ask(client, asker, eid).json()["id"]
    assert client.post(f"/v1/qa/{qid}/answer", json={"answer": "다섯 명 기준이었어요"}, headers=h(owner)).status_code == 200
    return eid, owner, asker, qid


def give(client, me, qid, chip=JUDGE, text=None):
    return client.post(f"/v1/qa/{qid}/helpful", json={"chip": chip, "text": text}, headers=h(me))


def test_give_once_per_answer_and_owner_sees_count_and_reasons(env):
    client, _ = env
    eid, owner, asker, qid = answered(client)
    reader = user()
    r = give(client, asker, qid)                                   # 질문자도 남길 수 있음
    assert r.status_code == 200 and r.json() == {"qa_id": qid, "i_helpful": True}
    assert give(client, reader, qid, "기타", "  실수한 팀원을 대하는 기준이 생겼어요 ").status_code == 200
    r = give(client, reader, qid, "바로 해볼 수 있는 방법을 얻었어요")
    assert r.status_code == 409 and r.json()["error"]["code"] == "HELPFUL_ALREADY_SENT"

    mine = detail_qa(client, owner, eid)[0]
    assert mine["helpful_count"] == 2
    assert mine["helpful_reasons"] == [{"chip": JUDGE, "text": None}, {"chip": "기타", "text": "실수한 팀원을 대하는 기준이 생겼어요"}]

    seen = detail_qa(client, reader, eid)[0]                       # 남에게는 수·이유 없이 내가 눌렀는지만
    assert seen["helpful_count"] is None and seen["helpful_reasons"] == [] and seen["i_helpful"] is True
    assert detail_qa(client, user(), eid)[0]["i_helpful"] is False

    # 카드 주인에게 helpful 알림 한 행 (같은 카드·같은 날은 묶음), 남긴 사람은 안 드러남
    rows = run(_sql("select count, payload from notification where user_id = $1 and type = 'helpful'", owner, fetch="all"))
    assert [r["count"] for r in rows] == [2]


def test_rules(env):
    client, _ = env
    eid, owner, asker, qid = answered(client)
    reader = user()
    assert give(client, owner, qid).json()["error"]["details"]["field"] == "qa_id"          # 내 답변
    waiting = ask(client, user(), eid).json()["id"]
    assert give(client, reader, waiting).json()["error"]["details"]["field"] == "qa_id"     # 답변 없음
    assert give(client, reader, qid, "좋아요").json()["error"]["details"]["field"] == "chip"
    for text in (None, "  ", "가" * 81):                                                     # 기타는 1~80자 필수
        assert give(client, reader, qid, "기타", text).json()["error"]["details"]["field"] == "text"
    assert give(client, reader, qid, JUDGE, "무시되는 글").status_code == 200                 # 다른 항목은 글 없이 저장
    got = {x["id"]: x for x in detail_qa(client, owner, eid)}           # 주인 화면은 답변 기다리는 질문이 먼저
    assert got[qid]["helpful_reasons"] == [{"chip": JUDGE, "text": None}]


def test_deleting_answer_removes_reasons(env):
    client, _ = env
    eid, owner, asker, qid = answered(client)
    reader = user()
    give(client, reader, qid)
    d = client.delete(f"/v1/qa/{qid}/answer", headers=h(owner)).json()
    assert d["helpful_count"] == 0 and d["helpful_reasons"] == [] and d["status"] == "waiting"
    client.post(f"/v1/qa/{qid}/answer", json={"answer": "다시 답했어요"}, headers=h(owner))
    assert give(client, reader, qid).status_code == 200                                       # 새 답변엔 다시 남길 수 있음


def test_blocked_giver_is_hidden_from_owner(env):
    client, _ = env
    eid, owner, asker, qid = answered(client)
    a, b = user(), user()
    give(client, a, qid); give(client, b, qid)
    run(_sql("insert into block (user_id, blocked_id) values ($1, $2)", owner, b))
    assert detail_qa(client, owner, eid)[0]["helpful_count"] == 1
