"""신고·차단·글쓰기 제한 (소윤, db/010·POST /reports·GET /reports/{id}). 운영자 처리는 SQL 함수를 직접 부른다."""
import json

import pytest

from test_integration_embedding import _reachable
from test_integration_qa import ask, card, detail_qa, env, h, notes, run, _sql, tok, user   # noqa: F401

pytestmark = pytest.mark.skipif(not _reachable(), reason="로컬 DB 없음")

AD = "홍보·광고"


def answered(client):
    eid, owner = card(tok())
    asker = user()
    qid = ask(client, asker, eid).json()["id"]
    client.post(f"/v1/qa/{qid}/answer", json={"answer": "다섯 명 기준이었어요"}, headers=h(owner))
    return eid, owner, asker, qid


def report(client, me, qid, target="question", reason=AD, note=None, block=False):
    return client.post("/v1/reports", json={"qa_id": qid, "target": target, "reason": reason, "note": note, "block": block},
                       headers=h(me))


def report_id(reporter, qid, target="question"):
    return run(_sql("select id from report where reporter_id = $1 and qa_id = $2 and target = $3", reporter, qid, target, fetch="val"))


def admin(sql, *args):
    return run(_sql(f"select {sql}", *args, fetch="val"))


def test_report_hides_for_reporter_only_and_is_idempotent(env):
    client, _ = env
    eid, owner, asker, qid = answered(client)
    me, other = user(), user()
    r = report(client, me, qid)
    assert r.status_code == 200 and r.json() == {"qa_id": qid, "target": "question", "blocked": False}
    assert report(client, me, qid).status_code == 200                       # 다시 신고해도 그대로
    assert run(_sql("select count(*) from report where reporter_id = $1", me, fetch="val")) == 1
    assert len(notes(me, "report_received")) == 1
    # payload 는 글자가 아니라 객체로 (재현 리뷰 12/27)
    assert run(_sql("select jsonb_typeof(payload) from notification where user_id = $1 and type = 'report_received'",
                    me, fetch="val")) == "object"
    assert notes(me, "report_received")[0]["payload"]["report_id"] == str(report_id(me, qid))
    assert detail_qa(client, me, eid) == []                                 # 나에게서 바로 숨김
    assert [x["id"] for x in detail_qa(client, other, eid)] == [qid]        # 남에게는 보임
    assert notes(asker, "report_received") == [] and notes(asker, "content_deleted") == []   # 쓴 사람에게 안 알림


def test_answer_report_hides_answer_and_owner_question_report_hides_for_all(env):
    client, _ = env
    eid, owner, asker, qid = answered(client)
    me = user()
    assert report(client, me, qid, "answer").status_code == 200
    mine = detail_qa(client, me, eid)[0]
    assert mine["answer"] is None and mine["answer_hidden"] is True and mine["status"] == "answered"
    assert detail_qa(client, asker, eid)[0]["answer"] == "다섯 명 기준이었어요"

    q2 = ask(client, user(), eid, "광고 같은 질문이에요 확인해 주세요").json()["id"]
    assert report(client, owner, q2).status_code == 200                     # 작성자가 내 카드 질문 신고
    assert q2 not in [x["id"] for x in detail_qa(client, me, eid)]          # 검토 동안 모두에게 숨김


def test_report_rules_and_block(env):
    client, _ = env
    eid, owner, asker, qid = answered(client)
    me = user()
    assert report(client, asker, qid).json()["error"]["details"]["field"] == "qa_id"            # 내 질문
    assert report(client, owner, qid, "answer").json()["error"]["details"]["field"] == "qa_id"  # 내 답변
    waiting = ask(client, user(), eid).json()["id"]
    assert report(client, me, waiting, "answer").json()["error"]["details"]["field"] == "qa_id" # 답변 없음
    assert report(client, me, qid, reason="싫어요").json()["error"]["details"]["field"] == "reason"
    for note in (None, " ", "가" * 81):
        assert report(client, me, qid, reason="기타", note=note).json()["error"]["details"]["field"] == "note"
    assert report(client, me, qid, target="writer").status_code == 400

    r = report(client, me, qid, "answer", block=True)                       # 카드 주인을 차단
    assert r.json()["blocked"] is True
    assert ask(client, me, eid).status_code == 404                           # 차단한 사람 카드에 질문 못 함
    assert client.get(f"/v1/cards/{eid}", headers=h(me)).status_code == 404


def test_admin_delete_counts_once_per_content_and_notifies(env):
    client, _ = env
    eid, owner, asker, qid = answered(client)
    a, b = user(), user()
    report(client, a, qid); report(client, b, qid)
    rid = report_id(a, qid)
    assert "1회" in admin("admin_delete_report($1, $2, '소윤')", rid, AD)
    assert run(_sql("select count(*) from qa where id = $1", qid, fetch="val")) == 0          # 질문 삭제
    assert run(_sql("select array_agg(distinct status) from report where qa_id = $1", qid, fetch="val")) == ["deleted"]
    assert run(_sql("select strikes from write_restriction where user_id = $1", asker, fetch="val")) == 1
    assert len(notes(a, "report_deleted")) == 1 and len(notes(b, "report_deleted")) == 1
    deleted = notes(asker, "content_deleted")
    assert [n["payload"]["reason"] for n in deleted] == [AD]

    # 글 삭제 안내 (QA-05a): 쓴 사람만
    r = client.get(f"/v1/reports/{deleted[0]['payload']['report_id']}", headers=h(asker)).json()
    assert r["content"] == "근무 시간표는 몇 명 기준으로 짰나요?" and r["reason"] == AD
    assert r["strikes"] == 1 and r["restricted_until"] is None and r["target"] == "question"
    for who in (a, owner):
        assert client.get(f"/v1/reports/{rid}", headers=h(who)).status_code == 404
    with pytest.raises(Exception):                                          # 이미 처리한 신고
        admin("admin_delete_report($1, $2, '소윤')", rid, AD)


def test_admin_delete_answer_and_restore(env):
    client, _ = env
    eid, owner, asker, qid = answered(client)
    me, fan = user(), user()
    client.post(f"/v1/qa/{qid}/helpful", json={"chip": "기타", "text": "고마워요"}, headers=h(fan))
    report(client, me, qid, "answer")
    admin("admin_delete_report($1, '부적절하거나 불쾌한 내용', '소윤')", report_id(me, qid, "answer"))
    q = detail_qa(client, asker, eid)[0]
    assert q["answer"] is None and q["status"] == "waiting" and q["helpful_count"] == 0       # 답변·도움 이유 지움
    assert run(_sql("select strikes from write_restriction where user_id = $1", owner, fetch="val")) == 1

    q2 = ask(client, user(), eid, "두 번째 질문이에요 괜찮은 질문").json()["id"]
    report(client, me, q2)
    assert q2 not in [x["id"] for x in detail_qa(client, me, eid)]           # 신고한 사람에게 숨김
    admin("admin_restore_report($1, '소윤')", report_id(me, q2))
    assert q2 in [x["id"] for x in detail_qa(client, me, eid)]               # 복구되면 신고한 사람에게도 다시 보임
    assert [n["payload"]["qa_id"] for n in notes(me, "report_restored")] == [q2]


def test_writer_deleting_first_still_resolves_all_reports(env):
    """질문자가 신고된 질문을 먼저 지워도 운영자 처리가 같은 글의 신고를 다 닫는다 (재현 리뷰 12/27)."""
    client, _ = env
    eid, owner = card(tok())
    asker, a, b = user(), user(), user()
    qid = ask(client, asker, eid).json()["id"]
    report(client, a, qid); report(client, b, qid)
    assert client.delete(f"/v1/qa/{qid}", headers=h(asker)).status_code == 200             # 먼저 지움
    assert run(_sql("select bool_and(qa_exists) from admin_report_queue where qa_id = $1", qid, fetch="val")) is False
    msg = admin("admin_delete_report($1, $2, '소윤')", report_id(a, qid), AD)
    assert "이미 지워진 글" in msg and "1회" in msg
    assert run(_sql("select array_agg(status) from report where qa_id = $1", qid, fetch="val")) == ["deleted", "deleted"]
    assert len(notes(a, "report_deleted")) == 1 and len(notes(b, "report_deleted")) == 1
    assert run(_sql("select strikes from write_restriction where user_id = $1", asker, fetch="val")) == 1

    q2 = ask(client, asker, eid, "다른 질문도 남겨 봅니다 확인").json()["id"]                # 복구도 같게
    report(client, a, q2)
    client.delete(f"/v1/qa/{q2}", headers=h(asker))
    admin("admin_restore_report($1, '소윤')", report_id(a, q2))
    assert run(_sql("select status from report where qa_id = $1", q2, fetch="val")) == "restored"


def test_deleting_old_answer_report_keeps_new_answer(env):
    """주인이 신고된 답변을 지우고 새로 쓰면, 예전 신고를 삭제해도 새 답변은 남는다."""
    client, _ = env
    eid, owner, asker, qid = answered(client)
    me = user()
    report(client, me, qid, "answer")
    client.delete(f"/v1/qa/{qid}/answer", headers=h(owner))
    client.post(f"/v1/qa/{qid}/answer", json={"answer": "새로 쓴 답변이에요"}, headers=h(owner))
    admin("admin_delete_report($1, $2, '소윤')", report_id(me, qid, "answer"), AD)
    assert detail_qa(client, asker, eid)[0]["answer"] == "새로 쓴 답변이에요"


def test_three_strikes_restrict_writing_for_seven_days(env):
    client, _ = env
    writer = user()
    reporter = user()
    cards = [card(tok()) for _ in range(4)]
    for eid, _o in cards[:3]:
        qid = ask(client, writer, eid).json()["id"]
        report(client, reporter, qid)
        msg = admin("admin_delete_report($1, $2, '소윤')", report_id(reporter, qid), AD)
    assert "3회" in msg and "제한" in msg
    until = notes(writer, "write_restricted")[0]["payload"]["until"]

    eid, owner = cards[3]
    r = ask(client, writer, eid)
    assert r.status_code == 403 and r.json()["error"] == {"code": "WRITE_RESTRICTED", "message": r.json()["error"]["message"],
                                                          "details": {"until": r.json()["error"]["details"]["until"]}}
    assert r.json()["error"]["details"]["until"][:16] == until[:16]
    # 답변도 못 씀 (내 카드에 온 질문)
    mine, _w = card(tok(), uid=writer)
    q = ask(client, user(), mine).json()["id"]
    assert client.post(f"/v1/qa/{q}/answer", json={"answer": "답이에요"}, headers=h(writer)).json()["error"]["code"] == "WRITE_RESTRICTED"

    # 7일 지남 → 다시 쓸 수 있고 0회부터
    run(_sql("update write_restriction set restricted_until = now() - interval '1 minute' where user_id = $1", writer))
    assert ask(client, writer, eid).status_code == 200
    assert run(_sql("select strikes from write_restriction where user_id = $1", writer, fetch="val")) == 0


def test_admin_lift_restriction(env):
    client, _ = env
    u = user()
    run(_sql("insert into write_restriction (user_id, strikes, restricted_until) values ($1, 3, now() + interval '7 days')", u))
    eid, _o = card(tok())
    assert ask(client, u, eid).status_code == 403
    admin("admin_lift_restriction($1, '소윤')", u)
    assert ask(client, u, eid).status_code == 200
    assert len(notes(u, "restriction_lifted")) == 1
    row = run(_sql("select strikes, lifted_by from write_restriction where user_id = $1", u, fetch="all"))[0]
    assert row["strikes"] == 0 and row["lifted_by"] == "소윤"


def test_app_roles_cannot_touch_report_tables_or_admin_functions(env):
    async def go():
        import asyncpg
        from test_integration_related import DB
        conn = await asyncpg.connect(DB)
        try:
            await conn.execute("set role authenticated")
            for sql in ("select * from report", "select * from write_restriction", "select * from admin_report_queue",
                        "select admin_lift_restriction(gen_random_uuid(), 'x')"):
                with pytest.raises(asyncpg.InsufficientPrivilegeError):
                    await conn.execute(sql)
        finally:
            await conn.close()
    run(go())


def test_moderation_texts():
    from app.notifications import text
    assert text.body("content_deleted", payload={"reason": AD}) == "홍보·광고로 확인되어 글이 삭제됐어요"
    assert text.body("content_deleted", payload=json.dumps({"reason": "기타"})) == "신고 검토 결과 글이 삭제됐어요"
    assert text.body("write_restricted", payload={"until": "2026-12-29T09:00:00+00:00"}) == "12월 29일까지 질문과 답변을 남길 수 없어요"
    assert text.body("report_restored") == "검토 결과 문제가 없어 글이 다시 보여요"
    assert text.body("restriction_lifted") == "이제 다시 질문하고 답변할 수 있어요"
