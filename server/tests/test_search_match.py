"""찾아보기 검색의 글자 맞추기 (app/search/match.py). DB 없음."""
from app.search import match


def hit(text, q):
    key, initials = match.query_key(q)
    return [text[s:e] for s, e in match.spans(text, key, initials)]


def test_ignores_spaces_and_returns_original_span():
    # 지은님 시안: "예비창업" 으로 한 줄 "예비 창업자로서 …" 가 걸린다. 굵게 칠할 곳은 띄어쓰기까지 포함한 원래 글
    text = "예비 창업자로서 직접 평가받는 것이 의미 있었다"
    key, initials = match.query_key("예비창업")
    assert match.spans(text, key, initials) == [(0, 5)]
    assert hit(text, "예비창업") == ["예비 창업"]
    assert hit(text, "예비 창 업") == ["예비 창업"]       # 검색어의 띄어쓰기도 무시


def test_case_insensitive_and_every_occurrence():
    assert hit("Figma 로 시안, figma 로 프로토타입", "FIGMA") == ["Figma", "figma"]


def test_initials_search():
    assert hit("취업 박람회 운영", "ㅊㅇㅂㄹㅎ") == ["취업 박람회"]
    assert hit("취업 박람회 운영", "취ㅇ") == ["취업"]       # 입력 중인 글자도 초성으로 맞춘다


def test_no_hit():
    assert hit("행사 운영", "창업") == []
    assert hit("", "창업") == []


def _card(**kw):
    card = {"activity_name": "교내 창업 동아리 데모데이", "role": "발표 담당"}
    snap = {"genre": "경영·마케팅", "did_chips": ["발표", "사업계획서 작성"], "custom_chips": [],
            "situation_chips": ["시간이 부족했다"], "one_liner": "예비 창업자로서 평가받았다",
            "did_notes": {"발표": "투자자 앞에서 창업 아이템 발표"}, "situation_notes": {}}
    snap.update(kw)
    return card, snap


def test_card_matches_lists_every_field_with_key_for_notes():
    card, snap = _card()
    key, initials = match.query_key("창업")
    got = [(m["field"], m["key"], m["text"][m["start"]:m["end"]]) for m in match.card_matches(card, snap, key, initials)]
    assert got == [("activity_name", None, "창업"), ("one_liner", None, "창업"), ("did_notes", "발표", "창업")]


def test_role_is_matched_as_shown_on_card_not_raw_snapshot():
    # 흐리기로 카드에 "행사 운영 담당"이 보이면, 스냅샷의 원래 직책 "기획팀장"으로는 걸리면 안 된다
    card = {"activity_name": "축제", "role": "행사 운영 담당"}
    snap = {"role": "기획팀장", "did_chips": []}
    key, initials = match.query_key("기획팀장")
    assert match.card_matches(card, snap, key, initials) == []
    key, initials = match.query_key("운영담당")
    assert [m["field"] for m in match.card_matches(card, snap, key, initials)] == ["role"]


def test_rank_prefers_heavier_field_then_prefix_then_more_fields():
    def m(field, start=1, text="x"):
        return {"field": field, "key": None, "text": text, "start": start, "end": start + 1}
    chips = match.rank_key([m("did_chips")])
    liner = match.rank_key([m("one_liner", start=0)])
    genre = match.rank_key([m("genre", start=0)])
    assert chips < liner < genre                                   # 칩 > 한 줄 > 분야
    assert match.rank_key([m("did_chips", start=0)]) < chips       # 같은 칸이면 앞부분 일치가 먼저
    assert match.rank_key([m("did_chips"), m("one_liner")]) < chips   # 그다음 걸린 칸 수
