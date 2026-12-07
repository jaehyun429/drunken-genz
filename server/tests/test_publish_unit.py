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
