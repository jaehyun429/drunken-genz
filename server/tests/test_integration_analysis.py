"""로컬 Postgres 가 있을 때만. LLM 은 가짜로 바꿔 끼운다.
   bash ../db/apply_local.sh 로 DB 를 올린 뒤:  pytest tests/test_integration_analysis.py"""
import asyncio, datetime, uuid
import pytest, asyncpg
from fastapi.testclient import TestClient

from test_integration_embedding import DB, _reachable

pytestmark = pytest.mark.skipif(not _reachable(), reason="로컬 DB 없음")

P_TIRED = {"text": "지쳤다고 고른 기록이 두 개 있어요.", "evidence": ["e1", "e2"]}
P_OFFLINE = {"text": "오프라인으로 한 활동이 세 개 있어요.", "evidence": ["e1", "e2", "e3"]}
P_PEOPLE = {"text": "손님을 직접 만나는 일을 여러 번 골랐어요.", "evidence": ["e2", "e3"]}


class FakeLLM:
    def __init__(self):
        self.calls, self.users, self.answer, self.fail = 0, [], [P_TIRED, P_OFFLINE], False
        self.existing = []      # 번호가 붙은 문장(p1, n1)의 근거를 다시 센 것

    async def __call__(self, system, user, schema, **kw):
        from app.llm.client import LLMConnectionError, LLMResult
        self.calls += 1
        self.users.append(user)
        if self.fail:
            raise LLMConnectionError("가짜 연결 실패")
        return LLMResult(data={"patterns": self.answer, "existing": self.existing}, model="fake", prompt_tokens=1, completion_tokens=1, attempts=1)


class FakeCriteria:
    """선택 기준 문장 모델. 기본은 '못 찾음'(빈 글)이라 다른 테스트에 영향이 없다."""
    def __init__(self):
        self.calls, self.users, self.answer, self.fail = 0, [], {"private": "", "public": ""}, False

    async def __call__(self, system, user, schema, **kw):
        from app.llm.client import LLMConnectionError, LLMResult
        self.calls += 1
        self.users.append(user)
        if self.fail:
            raise LLMConnectionError("가짜 연결 실패")
        return LLMResult(data=dict(self.answer), model="fake", prompt_tokens=1, completion_tokens=1, attempts=1)


@pytest.fixture
def env(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", DB)
    monkeypatch.setenv("AUTH_DEV_BYPASS", "1")
    monkeypatch.setenv("WEBHOOK_SECRET", "s3cret")
    from app.config import settings; settings.cache_clear()
    fake = FakeLLM()
    import app.analysis.generate as gen
    monkeypatch.setattr(gen, "complete_json", fake)
    import app.analysis.criteria as crit
    fake.criteria = FakeCriteria()
    monkeypatch.setattr(crit, "complete_json", fake.criteria)
    from app.main import app
    with TestClient(app) as client:
        yield client, fake


def db(fn):
    async def go():
        conn = await asyncpg.connect(DB)
        try:
            return await fn(conn)
        finally:
            await conn.close()
    return asyncio.run(go())


def new_user():
    uid = uuid.uuid4()
    db(lambda c: c.execute("insert into auth.users (id) values ($1)", uid))
    return uid


def add_exp(uid, name, minutes_ago, one_liner="한 줄", status="done"):
    """created_at 을 벌려 넣어 번호(e1, e2 …)가 넣은 순서대로 붙게 한다."""
    return db(lambda c: c.fetchval(
        "insert into experience (user_id, status, activity_name, genre, role, period_start, did_chips, conditions, "
        " emotion_chips, one_liner, created_at) values ($1, $2, $3, '서비스·응대', '직원', '2026-01', '{고객 응대}', "
        " '{\"방식\": \"오프라인\"}', '{지침}', $4, now() - make_interval(mins => $5)) returning id",
        uid, status, name, one_liner, minutes_ago))


def add_log(uid, eid, date, one_liner):
    lid = uuid.uuid4()
    db(lambda c: c.execute(
        "insert into experience_log (id, experience_id, user_id, log_date, situation_chips, emotion_chips, one_liner) "
        "values ($1, $2, $3, $4, '{손님이 몰렸다}', '{지침}', $5)", lid, eid, uid, datetime.date.fromisoformat(date), one_liner))
    return lid


def three(uid):
    return [add_exp(uid, n, m) for n, m in (("카페 알바", 30), ("편의점 야간 알바", 20), ("축제 부스", 10))]


def auth(uid):
    return {"Authorization": f"Bearer dev:{uid}"}


def call(client, uid, force=None):
    return client.post("/v1/analysis", headers=auth(uid), json=None if force is None else {"force": force})


def test_locked_under_three_records_and_no_llm_call(env):
    client, fake = env
    uid = new_user()
    add_exp(uid, "카페 알바", 20); add_exp(uid, "편의점 야간 알바", 10)
    r = call(client, uid)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["locked"] is True and body["record_count"] == 2 and body["patterns"] == []
    assert body["last_updated"] is None and body["has_new_records"] is False
    assert set(body) == {"locked", "record_count", "patterns", "criteria", "saved_questions", "last_updated", "has_new_records",
                         "reask_count"}
    assert body["reask_count"] == 0
    assert fake.calls == 0
    assert db(lambda c: c.fetchval("select count(*) from analysis_run where user_id = $1", uid)) == 0


def test_logs_count_as_records_and_can_be_evidence(env):
    client, fake = env
    uid = new_user()
    eid = add_exp(uid, "카페 알바", 30, status="in_progress")
    l1 = add_log(uid, eid, "2026-10-20", "주말 매출 얘기 또 들음")
    add_log(uid, eid, "2026-11-03", "단골이 이름을 물어봤다")
    fake.answer = [{"text": "매출 이야기를 두 번 적었어요.", "evidence": ["e1", "e1.l1"]}]
    body = call(client, uid).json()
    assert body["locked"] is False and body["record_count"] == 3 and fake.calls == 1
    assert "[e1.l1] 카페 알바 회차 기록 2026-10-20" in fake.users[0] and "[e1.l2]" in fake.users[0]
    [pat] = body["patterns"]
    assert pat["feedback"] is None and pat["edited_text"] is None and pat["reask"] is None
    assert pat["evidence"] == [
        {"experience_id": str(eid), "activity_name": "카페 알바", "log_id": None, "log_date": None},
        {"experience_id": str(eid), "activity_name": "카페 알바", "log_id": str(l1), "log_date": "2026-10-20"}]


def test_stored_result_until_records_change_and_force(env):
    client, fake = env
    uid = new_user()
    three(uid)
    first = call(client, uid).json()
    assert len(first["patterns"]) == 2 and first["has_new_records"] is False and fake.calls == 1

    again = call(client, uid, force=True).json()          # 기록이 그대로면 force 여도 LLM 을 안 부른다
    assert fake.calls == 1 and again["patterns"] == first["patterns"] and again["last_updated"] == first["last_updated"]

    add_exp(uid, "공모전", 1)
    stale = call(client, uid).json()                      # 새 기록이 생겨도 force 없이는 저장된 결과
    assert fake.calls == 1 and stale["has_new_records"] is True and stale["record_count"] == 4
    assert stale["patterns"] == first["patterns"]

    fake.answer = [P_PEOPLE]
    fresh = call(client, uid, force=True).json()
    assert fake.calls == 2 and fresh["has_new_records"] is False
    assert [p["text"] for p in fresh["patterns"]] == [P_PEOPLE["text"]], "피드백 없는 패턴은 새 결과로 바뀐다"
    assert fresh["last_updated"] > first["last_updated"]


def test_feedback_decides_what_survives_a_recompute(env):
    client, fake = env
    uid = new_user()
    three(uid)
    fake.answer = [P_TIRED, P_OFFLINE, P_PEOPLE]
    offline, tired, people = call(client, uid).json()["patterns"]
    assert offline["text"] == P_OFFLINE["text"] and len(offline["evidence"]) == 3, "근거 수 많은 순, 같으면 모델이 낸 순서"
    assert [tired["text"], people["text"]] == [P_TIRED["text"], P_PEOPLE["text"]]

    def fb(pid, feedback, edited=None):
        return client.post("/v1/analysis/feedback", headers=auth(uid),
                           json={"pattern_id": pid, "feedback": feedback, "edited_text": edited})

    r = fb(tired["id"], "yes")
    assert r.status_code == 200 and r.json()["pattern"]["feedback"] == "yes" and r.json()["pattern"]["hidden"] is False
    r = fb(offline["id"], "no")
    assert r.json()["pattern"]["hidden"] is True
    assert fb(people["id"], "edit").status_code == 400, "고친 문장 없이 edit 는 안 됨"
    r = fb(people["id"], "edit", "가" * 61)      # ANA-01b-①: 최대 60자
    assert r.status_code == 400 and r.json()["error"]["details"] == {"field": "edited_text", "max": 60}
    assert fb(people["id"], "edit", "가" * 60).status_code == 200
    r = fb(people["id"], "edit", "  손님과  얘기하는 일을 골랐어요 ")
    assert r.json()["pattern"]["edited_text"] == "손님과 얘기하는 일을 골랐어요"
    assert fb(people["id"], "maybe").status_code == 400
    assert fb(str(uuid.uuid4()), "yes").status_code == 404
    other = new_user()
    r = client.post("/v1/analysis/feedback", headers=auth(other), json={"pattern_id": tired["id"], "feedback": "no"})
    assert r.status_code == 404 and r.json()["error"]["code"] == "NOT_FOUND", "남의 패턴은 없는 것과 같다"

    shown = call(client, uid).json()["patterns"]
    assert [p["id"] for p in shown] == [tired["id"], people["id"]], "아니에요는 바로 숨는다"
    assert shown[1]["text"] == P_PEOPLE["text"] and shown[1]["edited_text"] == "손님과 얘기하는 일을 골랐어요"

    # 새 기록 → 다시 분석. 모델이 숨긴 패턴과 남겨둔 패턴을 또 내도 받지 않는다
    add_exp(uid, "공모전", 1)
    fake.answer = [{"text": "오프라인으로 한 활동이 네 개 있어요.", "evidence": ["e1", "e2", "e3", "e4"]},
                   {"text": "지쳤다고 고른 기록이 세 개 있어요.", "evidence": ["e1", "e2", "e4"]},
                   {"text": "고객 응대를 맡은 기록이 네 개 있어요.", "evidence": ["e1", "e4"]}]
    after = call(client, uid, force=True).json()["patterns"]
    assert [p["text"] for p in after] == [P_TIRED["text"], P_PEOPLE["text"], "고객 응대를 맡은 기록이 네 개 있어요."]
    assert [p["id"] for p in after][:2] == [tired["id"], people["id"]]
    prompt = fake.users[-1]
    assert "## 이미 있는 문장\n- [p1] " + P_TIRED["text"] in prompt and "## 만들지 않을 문장\n- [n1] " + P_OFFLINE["text"] in prompt
    assert "손님과 얘기하는 일을 골랐어요" not in prompt, "사용자가 고친 문장은 입력에 넣지 않는다"
    assert db(lambda c: c.fetchval("select count(*) from analysis_pattern where user_id = $1 and hidden", uid)) == 1


def fb(client, uid, pid, feedback):
    r = client.post("/v1/analysis/feedback", headers=auth(uid), json={"pattern_id": pid, "feedback": feedback})
    assert r.status_code == 200, r.text
    return r.json()["pattern"]


def by_text(patterns):
    return {p["text"]: p for p in patterns}


def test_later_stays_as_pending_and_no_can_be_undone(env):
    """기능명세서 15장: 아직 모르겠어요는 문장을 그대로 두고, 근거가 늘기 전에는 다른 패턴 뒤로 밀린다."""
    client, fake = env
    uid = new_user()
    three(uid)
    offline, tired = call(client, uid).json()["patterns"]
    assert fb(client, uid, tired["id"], "later")["feedback"] == "later"
    fb(client, uid, offline["id"], "no")
    assert fb(client, uid, offline["id"], "yes")["hidden"] is False
    add_exp(uid, "공모전", 0)
    fake.answer = [P_PEOPLE]
    body = call(client, uid, force=True).json()
    after = body["patterns"]
    assert [p["text"] for p in after] == [P_OFFLINE["text"], P_PEOPLE["text"], P_TIRED["text"]], "확인 중은 맨 뒤"
    assert after[2]["id"] == tired["id"] and after[2]["feedback"] == "later" and after[2]["reask"] is None
    assert body["reask_count"] == 0


def test_pending_pattern_is_asked_again_when_its_evidence_grows(env):
    client, fake = env
    uid = new_user()
    e1, e2, e3 = three(uid)
    fake.answer = [P_TIRED]
    [tired] = call(client, uid).json()["patterns"]
    fb(client, uid, tired["id"], "later")

    # 새 기록이 생겼지만 그 패턴의 근거로 붙지 않았다 → 그대로 확인 중
    add_exp(uid, "공모전", 0)
    fake.answer, fake.existing = [], [{"id": "p1", "evidence": ["e1", "e2"]}]
    body = call(client, uid, force=True).json()
    assert body["reask_count"] == 0 and body["patterns"][0]["reask"] is None
    assert "## 이미 있는 문장\n- [p1] " + P_TIRED["text"] in fake.users[-1]

    # 새 기록이 근거로 붙었다 → '기록이 늘었어요. 다시 확인해볼까요?'
    e5 = add_exp(uid, "학원 조교", 0)
    fake.existing = [{"id": "p1", "evidence": ["e1", "e2", "e5"]}]
    body = call(client, uid, force=True).json()
    [pat] = body["patterns"]
    assert pat["id"] == tired["id"] and pat["feedback"] == "later" and pat["reask"] == "more_evidence"
    assert [ev["experience_id"] for ev in pat["evidence"]] == [str(e1), str(e2), str(e5)] and body["reask_count"] == 1

    # 다시 묻는 동안에는 근거 수 순위에 들어온다. 더 뚜렷한 패턴이 5개 있으면 한도 밖으로 빠진다 (상태는 남는다)
    assert fb(client, uid, tired["id"], "later")["reask"] is None, "응답하면 다시 묻기 표시가 꺼진다"
    add_exp(uid, "축제 스태프", 0)
    fake.existing = [{"id": "p1", "evidence": ["e1", "e2", "e5"]}]
    fake.answer = [{"text": t, "evidence": ["e1", "e2", "e3", "e4"]} for t in (
        "오프라인으로 한 활동이 네 개 있어요.", "손님을 직접 만나는 일을 여러 번 골랐어요.",
        "주말 근무를 맡았다고 적었어요.", "마감 정리를 혼자 끝낸 날을 남겼어요.", "신메뉴 설명을 준비한 일을 적었어요.")]
    body = call(client, uid, force=True).json()
    assert len(body["patterns"]) == 5 and tired["id"] not in [p["id"] for p in body["patterns"]]
    assert db(lambda c: c.fetchval("select feedback from analysis_pattern where id = $1", uuid.UUID(tired["id"]))) == "later"


def test_no_comes_back_once_when_new_records_repeat_it(env):
    """15장: 아니에요는 숨기고, 기록 5개 이후 새 기록에서 또 보일 때만 한 번 다시 보여준다. 또 아니에요면 영구 제외."""
    client, fake = env
    uid = new_user()
    three(uid)
    fake.answer = [P_TIRED]
    [tired] = call(client, uid).json()["patterns"]
    assert fb(client, uid, tired["id"], "no")["hidden"] is True
    fake.answer = []

    def update(existing):
        fake.existing = existing
        return call(client, uid, force=True).json()

    add_exp(uid, "공모전", 0)                                   # 기록 4개: 새 기록에 있어도 아직 아니다
    assert update([{"id": "n1", "evidence": ["e4"]}])["patterns"] == []
    assert "## 만들지 않을 문장\n- [n1] " + P_TIRED["text"] in fake.users[-1]
    add_exp(uid, "학원 조교", 0)                                # 기록 5개인데 모델이 옛 기록만 댔다
    assert update([{"id": "n1", "evidence": ["e3"]}])["patterns"] == []
    e6 = add_exp(uid, "축제 스태프", 0)
    body = update([{"id": "n1", "evidence": ["e1", "e4", "e6"]}])
    [pat] = body["patterns"]
    assert pat["id"] == tired["id"] and pat["feedback"] is None
    assert pat["reask"] == "repeated" and pat["reask_new_count"] == 2 and body["reask_count"] == 1
    assert len(pat["evidence"]) == 4 and pat["evidence"][-1]["experience_id"] == str(e6)

    add_exp(uid, "도서관 근로", 0)                              # 응답 없이 다시 분석해도 그대로 묻는다
    [pat] = update([])["patterns"]
    assert pat["id"] == tired["id"] and pat["reask"] == "repeated"

    assert fb(client, uid, tired["id"], "no")["hidden"] is True
    add_exp(uid, "멘토링", 0)
    assert update([{"id": "n1", "evidence": ["e8"]}])["patterns"] == [], "두 번째 아니에요는 영구 제외"
    row = db(lambda c: c.fetchrow("select hidden, excluded, resurfaced from analysis_pattern where id = $1", uuid.UUID(tired["id"])))
    assert tuple(row) == (True, True, True)


def test_llm_failure_is_ai_unavailable_and_stores_nothing(env):
    client, fake = env
    uid = new_user()
    three(uid)
    fake.fail = True
    r = call(client, uid)
    assert r.status_code == 503 and r.json()["error"]["code"] == "AI_UNAVAILABLE"
    assert r.json()["error"]["details"] == {"reason": "connection"}
    assert db(lambda c: c.fetchval("select count(*) from analysis_run where user_id = $1", uid)) == 0
    fake.fail = False
    assert len(call(client, uid).json()["patterns"]) == 2


def test_zero_patterns_is_stored_as_a_result(env):
    client, fake = env
    uid = new_user()
    three(uid)
    fake.answer = []
    body = call(client, uid).json()
    assert body["locked"] is False and body["patterns"] == [] and body["last_updated"] is not None
    call(client, uid)
    assert fake.calls == 1


def test_pattern_disappears_when_its_evidence_is_deleted(env):
    client, fake = env
    uid = new_user()
    e1, e2, e3 = three(uid)
    add_exp(uid, "공모전", 1)
    first = call(client, uid).json()["patterns"]
    assert len(first) == 2
    db(lambda c: c.execute("delete from experience where id = $1", e1))
    db(lambda c: c.execute("update experience set activity_name = '편의점 알바' where id = $1", e2))
    body = call(client, uid).json()
    assert [p["text"] for p in body["patterns"]] == [P_OFFLINE["text"]], "근거가 1개 남은 패턴은 안 보인다"
    assert [ev["experience_id"] for ev in body["patterns"][0]["evidence"]] == [str(e2), str(e3)]
    assert body["patterns"][0]["evidence"][0]["activity_name"] == "편의점 알바", "근거의 활동명은 지금 이름"
    assert body["has_new_records"] is True and fake.calls == 1


def test_only_my_records_go_to_the_model_and_saved_questions_come_back(env):
    client, fake = env
    me, other = new_user(), new_user()
    e1, _, _ = three(me)
    add_exp(other, "남의 기록", 5, one_liner="남의비밀한줄")
    qid = db(lambda c: c.fetchval(
        "insert into question (experience_id, user_id, source_activity_name, type, axis, text, source, saved) "
        "values ($1, $2, '카페 알바', 'try_next', 'role', '매니저 역할을 해보는 것은 어떨까요?', '직원', true) returning id", e1, me))
    db(lambda c: c.execute(
        "insert into question (experience_id, user_id, source_activity_name, type, axis, text, source) "
        "values ($1, $2, '카페 알바', 'imagine', 'situation', '안 담은 질문이요?', '한 줄')", e1, me))
    body = call(client, me).json()
    assert "남의비밀한줄" not in fake.users[0] and "남의 기록" not in fake.users[0]
    assert "매니저 역할" not in fake.users[0], "담은 질문은 v1 입력에 넣지 않는다"
    assert [q["id"] for q in body["saved_questions"]] == [str(qid)]
    assert body["saved_questions"][0]["text"] == "매니저 역할을 해보는 것은 어떨까요?"
    assert body["criteria"] == {"private": None, "public": None, "retry_left": 3, **NO_FB}


def test_requires_auth(env):
    client, _ = env
    assert client.post("/v1/analysis").status_code == 401


C_ONE = {"private": "손님을 직접 만나는 일을 여러 번 골랐어요.", "public": "사람을 직접 만나는 일을 골라 왔어요."}
C_TWO = {"private": "오프라인으로 하는 일을 여러 번 골랐어요.", "public": "현장에서 하는 일을 골라 왔어요."}
NO_FB = {"feedback": None, "edited_private": None, "edited_public": None, "reask": False}   # 응답 전


def test_criteria_is_made_once_per_analysis_from_my_pattern_sentences(env):
    """선택 기준 문장 (ANA-01-④): 분석이 계산된 뒤 한 번 만들고, 다시 읽을 때는 모델을 안 부른다."""
    client, fake = env
    uid = new_user(); three(uid)
    fake.criteria.answer = C_ONE
    body = call(client, uid).json()
    assert body["criteria"] == {**C_ONE, "retry_left": 3, **NO_FB} and fake.criteria.calls == 1
    assert P_TIRED["text"] in fake.criteria.users[0] and P_OFFLINE["text"] in fake.criteria.users[0]
    assert "한 줄" not in fake.criteria.users[0], "기록 원문이 아니라 패턴 문장만 보낸다"
    assert call(client, uid).json()["criteria"]["private"] == C_ONE["private"] and fake.criteria.calls == 1
    add_exp(uid, "새 활동", 1); fake.criteria.answer = C_TWO                 # 기록이 바뀌어 다시 분석하면 새로 만든다
    assert call(client, uid, force=True).json()["criteria"]["private"] == C_TWO["private"] and fake.criteria.calls == 2


def test_criteria_needs_two_patterns_and_survives_model_failure_and_bad_sentences(env):
    client, fake = env
    uid = new_user(); three(uid)
    fake.answer = [P_TIRED]; fake.criteria.answer = C_ONE
    assert call(client, uid).json()["criteria"]["private"] is None and fake.criteria.calls == 0, "패턴 하나로는 안 만든다"
    uid2 = new_user(); three(uid2)
    fake.answer = [P_TIRED, P_OFFLINE]; fake.criteria.fail = True
    r = call(client, uid2)
    assert r.status_code == 200 and len(r.json()["patterns"]) == 2 and r.json()["criteria"]["private"] is None, "실패해도 분석은 나간다"
    assert call(client, uid2).status_code == 200 and fake.criteria.calls == 1, "읽을 때마다 다시 부르지 않는다"
    uid3 = new_user(); three(uid3)
    fake.criteria.fail = False
    fake.criteria.answer = {"private": "손님을 잘 대하는 강점이 있어요.", "public": C_ONE["public"]}
    assert call(client, uid3).json()["criteria"] == {"private": None, "public": None, "retry_left": 3, **NO_FB}, "평가하는 말은 버리고 공개용만 내지 않는다"
    uid4 = new_user(); three(uid4)
    fake.criteria.answer = {"private": C_ONE["private"], "public": "가" * 59 + "요."}
    assert call(client, uid4).json()["criteria"] == {"private": C_ONE["private"], "public": None, "retry_left": 3, **NO_FB}, "60자 넘는 공개용만 비운다"


def test_criteria_retry_gives_a_new_sentence_three_times_a_day(env):
    client, fake = env
    uid = new_user(); three(uid)
    retry = lambda: client.post("/v1/analysis/criteria/retry", headers=auth(uid))
    assert retry().status_code == 404, "분석 전에는 없다"
    fake.criteria.answer = C_ONE
    call(client, uid)
    fake.criteria.answer = C_TWO
    r = retry()
    assert r.status_code == 200 and r.json() == {"criteria": {**C_TWO, "retry_left": 2, **NO_FB}}
    assert C_ONE["private"] in fake.criteria.users[-1].split("## 만들지 않을 문장")[1], "아니에요 한 문장을 막는 목록으로 보낸다"
    fake.criteria.answer = C_ONE                                           # 막은 문장을 모델이 또 내면 버린다
    assert retry().json() == {"criteria": {"private": None, "public": None, "retry_left": 1, **NO_FB}}
    fake.criteria.fail = True
    r = retry()
    assert r.status_code == 503 and r.json()["error"]["code"] == "AI_UNAVAILABLE"
    assert call(client, uid).json()["criteria"]["retry_left"] == 1, "모델 실패는 세지 않는다"
    fake.criteria.fail = False; fake.criteria.answer = C_TWO
    assert retry().json()["criteria"]["retry_left"] == 0
    r = retry()
    assert r.status_code == 429 and r.json()["error"]["code"] == "ANALYSIS_CRITERIA_LIMIT" and r.json()["error"]["details"] == {"limit": 3}


def test_criteria_feedback_keeps_the_sentence_and_later_asks_again_when_evidence_grows(env):
    """선택 기준 문장의 응답 (ANA-01-④, 15장): 맞아요·수정할게요는 다시 분석해도 남고, 아직 모르겠어요는 근거가 늘면 다시 묻는다."""
    client, fake = env
    uid = new_user(); three(uid)
    fb = lambda **body: client.post("/v1/analysis/criteria/feedback", headers=auth(uid), json=body)
    assert fb(feedback="yes").status_code == 404, "문장이 없으면 응답할 것이 없다"
    fake.criteria.answer = C_ONE
    call(client, uid)
    assert fb(feedback="no").status_code == 400 and fb(feedback="edit").status_code == 400
    assert fb(feedback="edit", edited_private="가" * 61).status_code == 400
    r = fb(feedback="later")
    assert r.status_code == 200 and r.json()["criteria"] == {**C_ONE, "retry_left": 3, **NO_FB, "feedback": "later"}
    add_exp(uid, "새 활동", 1)
    fake.answer = [P_TIRED, {**P_OFFLINE, "evidence": ["e1", "e2", "e3", "e4"]}]; fake.criteria.answer = C_TWO
    got = call(client, uid, force=True).json()["criteria"]
    assert got["private"] == C_ONE["private"] and got["reask"] is True and fake.criteria.calls == 1, "문장은 그대로 두고 다시 묻는다"
    r = fb(feedback="edit", edited_private="  사람을 만나는 자리를   골라 왔어요. ")
    assert r.json()["criteria"] == {**C_ONE, "retry_left": 3, **NO_FB, "feedback": "edit", "edited_private": "사람을 만나는 자리를 골라 왔어요."}
    add_exp(uid, "또 새 활동", 0)
    got = call(client, uid, force=True).json()["criteria"]
    assert got["feedback"] == "edit" and got["private"] == C_ONE["private"] and got["reask"] is False and fake.criteria.calls == 1
    r = client.post("/v1/analysis/criteria/retry", headers=auth(uid))                # 아니에요 → 새 문장, 응답은 지워진다
    assert r.json()["criteria"] == {**C_TWO, "retry_left": 2, **NO_FB}


def test_my_answers_and_done_links_go_into_the_analysis_input(env):
    """더 적어보기 답과 '이미 해봤어요'로 이은 질문은 분석이 읽는다 (POL-07 답한 질문, POL-11, 14.1). 남의 것은 안 읽는다."""
    client, fake = env
    uid = new_user(); e1, e2, e3 = three(uid)
    other = new_user(); o1 = add_exp(other, "남의 활동", 5)
    q = ("insert into question (user_id, experience_id, source_activity_name, type, axis, text, source, answer, answered_at, "
         " linked_experience_id) values ($1,$2,'활동',$3,$4,$5,$6,$7::text, case when $7::text is null then null else now() end,$8) returning id")
    db(lambda c: c.execute(q, uid, e1, "write_more", "gap_result", "그 뒤로 어떻게 됐나요?", "결과·배움", "단골이 늘었다", None))
    db(lambda c: c.execute(q, uid, e1, "write_more", "gap_action", "왜 그렇게 했나요?", "내가 한 일·이유", None, None))
    done = db(lambda c: c.fetchval(q, uid, e1, "try_next", "role", "다음엔 매니저 역할에 지원해본다면 무엇부터 하고 싶나요?", "직원", None, e3))
    db(lambda c: c.execute("update question set done_answer = '축제에서 조장을 맡아 봤다' where id = $1", done))
    db(lambda c: c.execute(q, other, o1, "write_more", "gap_result", "남의 질문", "결과·배움", "남의 답", None))
    assert call(client, uid).status_code == 200
    sent = fake.users[0]
    first, third = sent.split("[e2]")[0], sent.split("[e3]")[1]
    assert "더 적어본 것:" in first and "  - 그 뒤로 어떻게 됐나요? → 단골이 늘었다" in first and "왜 그렇게 했나요?" not in sent
    assert "  - 다음엔 매니저 역할에 지원해본다면 무엇부터 하고 싶나요? → 축제에서 조장을 맡아 봤다" in third, "이어 둔 기록 쪽에 붙는다"
    assert "남의 답" not in sent
    db(lambda c: c.execute(q, uid, e2, "write_more", "gap_result", "그 뒤로 어떻게 됐나요?", "결과·배움", "야간이 익숙해졌다", None))
    assert call(client, uid).json()["has_new_records"] is True, "답을 남기면 분석 업데이트가 뜬다"
