"""흐리기·연락처·학교 넓히기 (app/publish/label.py, app/pii.py, app/publish/schools.py). DB 없이."""
from app import pii
from app.publish import schools
from app.publish.label import blur

SNAP = {"role": "행사기획팀 팀장", "role_broad": "행사 운영 담당", "period_start": "2026-03", "period_end": None,
        "official_org": {"id": "x", "name": "수원대학교"}, "official_period": 3}


def test_blur_follows_counts():
    # 지은 예시: 기관 전체 7개 → 학교명 공개, 같은 해 3개 → 기간 숨김. 같은 역할 1명 → 직책 넓힘
    c = blur({"role": SNAP["role"], "official_activity": {"name": "예창패"}}, SNAP,
             {"org_count": 7, "year_count": 3, "role_count": 1})
    assert c["role"] == "행사 운영 담당" and c["official_activity"]["org"] == "수원대학교"
    assert c["period_hidden"] and c["period_start"] is None and c["official_activity"]["period"] == 3 and c["blurred"]

    c = blur({"role": SNAP["role"], "official_activity": {"name": "예창패"}}, SNAP,
             {"org_count": 4, "year_count": 4, "role_count": 9})
    assert c["role"] == "행사기획팀 팀장" and c["official_activity"]["org"] is None and c["period_hidden"]


def test_blur_without_org_keeps_period():
    snap = {**SNAP, "official_org": None}
    c = blur({"role": snap["role"], "official_activity": None}, snap, {"role_count": 5})
    assert c["role"] == "행사기획팀 팀장" and c["period_start"] == "2026-03" and not c["period_hidden"] and not c["blurred"]
    assert blur({"role": "x", "official_activity": None}, {**snap, "role": "x"}, None)["role"] == "행사 운영 담당"


def test_pii_finds_phone_email_sns_but_not_months():
    text = "연락 010-1234-5678 / a.b@ex.com / 인스타: doo_dee / @mole_kim, 2026-03 시작"
    assert [f["type"] for f in pii.find(text)] == ["phone", "email", "sns", "sns"]
    assert pii.find("2026-03 부터 3개월, 20명") == []
    f = pii.find("메일 a@b.co")[0]
    assert "메일 a@b.co"[f["span"][0]:f["span"][1]] == "a@b.co"


def test_school_names_broadened(tmp_path, monkeypatch):
    p = tmp_path / "s.csv"
    p.write_text("name,region\n수원대학교,경기\n서울대학교,서울\n고려대학교,국내\n", encoding="utf-8")
    monkeypatch.setattr(schools, "CSV_PATH", p)
    schools._table.cache_clear()
    try:
        assert schools.replace_schools("수원대 학생회관 302호") == "경기 소재 대학 학생회관 302호"
        assert schools.replace_schools("서울 대학교 축제") == "서울 소재 대학 축제"
        assert schools.replace_schools("서울대에서 축제") == "서울 소재 대학에서 축제"   # 조사가 붙어도
        assert schools.replace_schools("고려대 학생회") == "국내 대학 학생회"         # 캠퍼스가 여러 지역
        for t in ("서울대공원 봉사", "서울대입구역 카페", "수원대회 스태프"):         # 학교 아닌 흔한 말
            assert schools.replace_schools(t) is None, t
        # 조사를 받침에 맞게 (대학교와 → 대학과)
        for t, want in [("수원대학교와 연합", "경기 소재 대학과 연합"), ("고려대가 주최", "국내 대학이 주최"),
                        ("수원대를 다니며", "경기 소재 대학을 다니며"), ("서울대는", "서울 소재 대학은"),
                        ("고려대랑 같이", "국내 대학이랑 같이"), ("수원대의 축제", "경기 소재 대학의 축제")]:
            assert schools.replace_schools(t) == want, t
        # 바로 뒤 캠퍼스 표기도 같이 (남기면 학교가 짐작됨). 캠프·캠핑은 아님
        for t, want in [("고려대학교 세종 캠퍼스 축제", "국내 대학 축제"), ("고려대(세종) 축제", "국내 대학 축제"),
                        ("고려대 세종캠에서", "국내 대학에서"), ("고려대 세종캠퍼스와", "국내 대학과"),
                        ("수원대 여름캠프 스태프", "경기 소재 대학 여름캠프 스태프")]:
            assert schools.replace_schools(t) == want, t
        # "○○대학" 줄임말. 대학원도 깨지지 않게
        assert schools.replace_schools("수원대학 축제") == "경기 소재 대학 축제"
        assert schools.replace_schools("수원대학원 연구실") == "경기 소재 대학원 연구실"
        assert schools.broaden_school("수원대학교") == "경기 소재 대학" and schools.broaden_school("모름대") is None
    finally:
        schools._table.cache_clear()


def test_school_rules_1220(tmp_path, monkeypatch):
    """12/20 A안: 띄어쓰기는 정식 이름만, 뒤에는 되는 말만, 줄임말 규칙. 평가는 scripts/school_mask_compare.py"""
    p = tmp_path / "s.csv"
    p.write_text("name,region\n서울대학교,서울\n이화여자대학교,서울\n서울교육대학교,서울\n한국항공대학교,경기\n"
                 "한국체육대학교,서울\n공주대학교,충남\n세종대학교,서울\n인천대학교,인천\n강남대학교,경기\n"
                 "한세대학교,경기\n숭실대학교,서울\n연세대학교,국내\n", encoding="utf-8")
    monkeypatch.setattr(schools, "CSV_PATH", p)
    schools._table.cache_clear()
    try:
        for t in ("서울 대치동 학원 조교", "한 세대 위 선배들과", "세종대왕 동상 앞 행사", "인천대교 마라톤",
                  "강남대로 카페", "체육대회 스태프", "교대 근무로 일했다", "서울대병원 봉사"):
            assert schools.replace_schools(t) is None, t                                # 학교 아닌 말
        for t, want in [("이화여대 축제", "서울 소재 대학 축제"), ("서울교대 교육 봉사", "서울 소재 대학 교육 봉사"),
                        ("항공대랑 드론 대회", "경기 소재 대학이랑 드론 대회"), ("한체대 수영부", "서울 소재 대학 수영부"),
                        ("국립공주대 축제", "충남 소재 대학 축제"), ("카이스트 연구실", "대전 소재 대학 연구실")]:
            assert schools.replace_schools(t) == want, t                                # 줄임말
        for t, want in [("서울대로 편입", "서울 소재 대학으로 편입"), ("연세대로 교환학생", "국내 대학으로 교환학생"),
                        ("숭실대생들이 모였다", "서울 소재 대학생들이 모였다"), ("서울대생 멘토", "서울 소재 대학생 멘토")]:
            assert schools.replace_schools(t) == want, t                                # ○○대로·○○대생
        assert schools.broaden_school("이화여대") == "서울 소재 대학"
    finally:
        schools._table.cache_clear()


def test_pii_warnings_check_custom_and_situation_chips():
    """01/02 B-26: 직접 입력 칩(한 일·상황) 글자에 연락처가 있어도 미리보기에서 경고."""
    from app.publish.router import pii_warnings
    exp = {"custom_chips": ["인스타 @doo_dee", "포스터"], "situation_chips": ["바쁨", "문의 010-1234-5678"]}
    assert pii_warnings(exp, None) == [
        {"field": "custom_chips", "chip": "인스타 @doo_dee", "pattern": "sns"},
        {"field": "situation_chips", "chip": "문의 010-1234-5678", "pattern": "phone"}]
