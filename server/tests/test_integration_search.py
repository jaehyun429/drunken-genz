"""찾아보기 검색 GET /v1/search. 로컬 Postgres 가 있을 때만.
   로컬 DB 에 다른 카드가 남아 있어도 안 섞이게, 테스트마다 고유한 글자(tok)를 넣고 그 글자로 찾는다."""
import json, uuid
import pytest

from test_integration_embedding import _reachable
from test_integration_related import env, run, _sql   # noqa: F401  (env 는 fixture)

pytestmark = pytest.mark.skipif(not _reachable(), reason="로컬 DB 없음")


def tok():
    return "zq" + uuid.uuid4().hex[:6]


def h(uid):
    return {"Authorization": f"Bearer dev:{uid}"}


def user():
    uid = uuid.uuid4()
    run(_sql("insert into auth.users (id) values ($1) on conflict do nothing", uid))
    return uid


def card(*, uid=None, visibility="anonymous", official=None, **snap_kw):
    """공개 카드 하나. snap_kw 는 스냅샷 칸 (빠진 칸은 기본값)."""
    uid = uid or user()
    snap = {"activity_name": "활동", "genre": "경영·마케팅", "role": "참여", "role_broad": "기획·마케팅 담당",
            "did_chips": ["발표"], "custom_chips": [], "situation_chips": [], "did_notes": {}, "situation_notes": {},
            "one_liner": None, "official_activity": None, "official_org": None, "snapshot_version": 2}
    snap.update(snap_kw)
    if official:
        snap["official_activity"] = {"id": str(official), "name": snap["activity_name"], "verified": True}
    eid = run(_sql(
        "insert into experience (user_id, activity_name, genre, role, period_start, did_chips, visibility, "
        " official_activity_id, published_at, published_snapshot) values ($1,$2,$3,$4,'2026-01',$5,$6,$7, clock_timestamp(), $8::jsonb) "
        "returning id", uid, snap["activity_name"], snap["genre"], snap["role"], snap["did_chips"], visibility,
        official, json.dumps(snap, ensure_ascii=False), fetch="val"))
    return eid, uid


def activity(name, *, status="verified", aliases=()):
    return run(_sql("insert into official_activity (name, organizer, aliases, status, genre) values ($1,'주최',$2,$3,'경영·마케팅') "
                    "returning id", name, list(aliases), status, fetch="val"))


def search(client, uid, q, **params):
    r = client.get("/v1/search", headers=h(uid), params={"q": q, **params})
    assert r.status_code == 200, r.text
    return r.json()


def ids(group):
    return [i["card"]["experience_id"] for i in group["items"]]


def test_content_finds_typed_text_ignoring_spaces_and_gives_span(env):
    client, _ = env
    t = tok(); me = user()
    hit, _u = card(activity_name=f"데모데이{t}", one_liner=f"예비 창업자{t}로서 평가받았다")
    card(activity_name=f"다른{t}", one_liner="상관없는 글")
    got = search(client, me, f"예비창업자{t}", group="content")["content"]
    assert ids(got) == [str(hit)] and got["total"] == 1
    m = got["items"][0]["matches"]
    assert [(x["field"], x["text"][x["start"]:x["end"]]) for x in m] == [("one_liner", f"예비 창업자{t}")]
    c = got["items"][0]["card"]                                   # PublicCard 모양 그대로
    assert c["activity_name"] == f"데모데이{t}" and c["is_mine"] is False
    # 초성으로도 (DB 의 hangul_initials 로 후보를 거르고 파이썬에서 맞춤)
    got = search(client, me, f"ㅇㅂㅊㅇㅈ{t}", group="content")["content"]
    assert ids(got) == [str(hit)]
    x = got["items"][0]["matches"][0]
    assert x["text"][x["start"]:x["end"]] == f"예비 창업자{t}"


def test_content_searches_chips_and_notes(env):
    client, _ = env
    t = tok(); me = user()
    a, _u = card(did_chips=[f"섭외{t}"])
    b, _u = card(custom_chips=[f"섭외{t}팀"])
    c, _u = card(situation_chips=["시간이 부족했다"], situation_notes={"시간이 부족했다": f"섭외{t} 가 늦어져서"})
    got = search(client, me, f"섭외{t}", group="content")["content"]
    assert set(ids(got)) == {str(a), str(b), str(c)}
    note = next(i for i in got["items"] if i["card"]["experience_id"] == str(c))["matches"][0]
    assert note["field"] == "situation_notes" and note["key"] == "시간이 부족했다"


def test_content_order_chip_before_one_liner(env):
    client, _ = env
    t = tok(); me = user()
    liner, _u = card(one_liner=f"{t} 이야기")          # 나중에 공개됐지만 한 줄은 칩보다 가볍다
    chip, _u = card(did_chips=[f"{t}"])
    run(_sql("update experience set published_at = now() + interval '1 minute' where id = $1", liner))
    assert ids(search(client, me, t, group="content")["content"]) == [str(chip), str(liner)]


def test_content_hides_mine_private_and_blocked(env):
    client, _ = env
    t = tok(); me = user()
    seen, _u = card(did_chips=[t])
    card(did_chips=[t], uid=me)
    card(did_chips=[t], visibility="private")
    _e, by_me = card(did_chips=[t]); _e, of_me = card(did_chips=[t])
    run(_sql("insert into block (user_id, blocked_id) values ($1,$2), ($3,$1)", me, by_me, of_me))
    assert ids(search(client, me, t, group="content")["content"]) == [str(seen)]


def test_blurred_role_is_not_searchable_by_original_title(env):
    # 같은 활동·역할 공개 기록이 5개보다 적으면 카드에 넓힌 직책이 보인다 → 원래 직책으로는 안 걸린다
    client, _ = env
    t = tok(); me = user()
    e, _u = card(activity_name=f"축제{t}", role=f"기획팀장{t}", role_broad=f"행사 운영 담당{t}", genre="행사 운영")
    assert search(client, me, f"기획팀장{t}", group="content")["content"]["items"] == []
    got = search(client, me, f"운영담당{t}", group="content")["content"]
    assert ids(got) == [str(e)] and got["items"][0]["card"]["role"] == f"행사 운영 담당{t}"


def test_activities_group_counts_public_only_and_hides_small_counts(env):
    client, _ = env
    t = tok(); me = user()
    big = activity(f"예비창업패키지{t}", aliases=[f"예창패{t}"])
    small = activity(f"예비창업 캠프{t}")
    activity(f"예비창업 대기{t}", status="pending")               # 검수 전은 안 나옴
    for _ in range(5):
        card(activity_name=f"예비창업패키지{t}", official=big)
    card(activity_name=f"예비창업패키지{t}", official=big, visibility="private")   # 비공개는 안 셈
    card(activity_name=f"예비창업 캠프{t}", official=small)

    got = search(client, me, f"예비창업{t}")["activities"]
    # 띄어쓰기를 무시하므로 "예비창업 캠프zq.." 는 "예비창업zq.." 로 안 걸리고 "예비창업패키지zq.." 도 안 걸린다
    assert got["items"] == []
    # "예비창업" 은 앞서 돌린 테스트가 남긴 활동에도 걸린다 → 다음 장까지 넘겨 이번 것만 모은다
    mine, cursor = {}, None
    while True:
        got = search(client, me, "예비창업", group="activities", **({"cursor": cursor} if cursor else {}))["activities"]
        mine.update({i["name"]: i for i in got["items"] if t in i["name"]})
        cursor = got["next_cursor"]
        if not cursor:
            break
    assert set(mine) == {f"예비창업패키지{t}", f"예비창업 캠프{t}"}
    assert mine[f"예비창업패키지{t}"]["experience_count"] == 5
    assert mine[f"예비창업 캠프{t}"]["experience_count"] is None
    m = mine[f"예비창업 캠프{t}"]["matches"][0]
    assert m["text"][m["start"]:m["end"]] == "예비창업"
    # 별칭으로 걸리면 이름에 칠할 곳이 없다
    alias = search(client, me, f"예창패{t}", group="activities")["activities"]["items"]
    assert [i["name"] for i in alias] == [f"예비창업패키지{t}"] and alias[0]["matches"] == []


def test_qa_group_searches_question_and_answer(env):
    client, _ = env
    t = tok(); me = user(); stranger = user()
    e, _owner = card(activity_name=f"캠프{t}")
    q1 = run(_sql("insert into qa (experience_id, asker_id, question, answer) values ($1,$2,$3,$4) returning id",
                  e, me, f"{t} 사업계획서는 얼마나 걸려요?", None, fetch="val"))
    q2 = run(_sql("insert into qa (experience_id, asker_id, question, answer) values ($1,$2,$3,$4) returning id",
                  e, stranger, "멘토링은 어땠나요?", f"{t} 피드백을 매주 받았어요", fetch="val"))
    got = search(client, me, t, group="qa")["qa"]["items"]
    assert [i["id"] for i in got] == [str(q1), str(q2)]           # 질문에서 걸린 것 먼저
    assert got[0]["is_mine"] is True and got[0]["status"] == "waiting" and got[0]["activity_name"] == f"캠프{t}"
    assert got[1]["matches"][0]["field"] == "answer" and "asker_id" not in got[1]
    run(_sql("insert into block (user_id, blocked_id) values ($1,$2)", me, stranger))
    assert [i["id"] for i in search(client, me, t, group="qa")["qa"]["items"]] == [str(q1)]


def test_all_shows_three_per_group_and_group_pages_by_cursor(env):
    client, _ = env
    t = tok(); me = user()
    for i in range(22):
        card(did_chips=[f"{t}"])
    allg = search(client, me, t)
    assert len(allg["content"]["items"]) == 3 and allg["content"]["total"] == 22
    assert allg["content"]["next_cursor"] is None and allg["activities"]["total"] == 0

    first = search(client, me, t, group="content")
    assert first["activities"] is None and first["qa"] is None
    assert len(first["content"]["items"]) == 20 and first["content"]["next_cursor"]
    second = search(client, me, t, group="content", cursor=first["content"]["next_cursor"])["content"]
    assert len(second["items"]) == 2 and second["next_cursor"] is None
    assert not set(ids(first["content"])) & set(ids(second))


def test_short_query_is_empty_and_bad_params_are_400(env):
    client, _ = env
    me = user()
    got = search(client, me, " 가 ")
    assert all(got[g] == {"items": [], "total": 0, "next_cursor": None} for g in ("activities", "content", "qa"))
    for params in ({"q": "창업", "group": "people"}, {"q": "창업", "cursor": "abc"},
                   {"q": "창업", "group": "content", "cursor": "!!"}, {"q": "가" * 41}):
        r = client.get("/v1/search", headers=h(me), params=params)
        assert r.status_code == 400 and r.json()["error"]["code"] == "VALIDATION_FAILED", params


def _report(reporter, qid, target, writer):
    run(_sql("insert into report (reporter_id, qa_id, target, writer_id, content, reason) values ($1,$2,$3,$4,'글','홍보·광고')",
             reporter, qid, target, writer))


def test_qa_group_hides_what_i_reported_like_card_detail(env):
    """검토 중인 신고: 내가 신고한 질문·카드 주인이 신고한 질문은 빠지고, 내가 신고한 답변은 글이 비워진다 (QA-05-③)."""
    client, _ = env
    t = tok(); me = user(); other = user(); asker = user()
    e, owner = card(activity_name=f"캠프{t}")
    ins = "insert into qa (experience_id, asker_id, question, answer) values ($1,$2,$3,$4) returning id"
    mine = run(_sql(ins, e, asker, f"{t} 내가 신고할 질문이에요", None, fetch="val"))
    by_owner = run(_sql(ins, e, asker, f"{t} 주인이 신고할 질문이에요", None, fetch="val"))
    ans = run(_sql(ins, e, asker, f"{t} 답변이 신고될 질문이에요", f"{t} 신고될 답변이에요", fetch="val"))
    only_ans = run(_sql(ins, e, asker, "답변으로만 걸리는 질문이에요", f"{t} 신고될 답변이에요", fetch="val"))
    ids = lambda who: {i["id"]: i for i in search(client, who, t, group="qa")["qa"]["items"]}
    assert set(ids(me)) == {str(mine), str(by_owner), str(ans), str(only_ans)}
    _report(me, mine, "question", asker); _report(owner, by_owner, "question", asker)
    _report(me, ans, "answer", owner); _report(me, only_ans, "answer", owner)
    got = ids(me)
    assert set(got) == {str(ans)}, "신고한 질문 둘은 빠지고, 답변 글자로만 걸리던 것도 빠진다"
    assert got[str(ans)]["answer"] is None and got[str(ans)]["answer_hidden"] is True and got[str(ans)]["status"] == "answered"
    assert all(m["field"] == "question" for m in got[str(ans)]["matches"])
    seen = ids(other)                                              # 남에게는 주인이 신고한 질문만 안 보인다
    assert set(seen) == {str(mine), str(ans), str(only_ans)} and seen[str(ans)]["answer_hidden"] is False
    run(_sql("update report set status = 'restored' where qa_id = $1", mine))
    assert str(mine) in ids(me), "검토가 끝나 되살아난 글은 다시 보인다"


def test_no_result_suggests_official_activities_with_similar_letters(env):
    """결과가 하나도 없으면 글자가 비슷한 공식 활동 최대 3개 (EXP-03b-② '혹시 이 활동인가요?')."""
    client, _ = env
    t = tok(); me = user()
    aid = activity(f"멋쟁이사자처럼{t}")
    got = search(client, me, f"멋쟁이사자처름{t}")                      # 한 글자 틀림
    assert all(got[g]["total"] == 0 for g in ("activities", "content", "qa"))
    assert 1 <= len(got["suggestions"]) <= 3 and got["suggestions"][0]["id"] == str(aid) and got["suggestions"][0]["matches"] == []
    assert search(client, me, f"멋쟁이사자처럼{t}")["suggestions"] == [], "결과가 있으면 안 준다"
    assert search(client, me, f"멋쟁이사자처름{t}", group="activities")["suggestions"] == [], "한 묶음만 볼 때는 안 준다"
    assert search(client, me, "뷁쉙퉳꿻뛣쀍")["suggestions"] == [], "닮은 것이 없으면 빈 목록"
