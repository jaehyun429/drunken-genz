"""연락처 찾기·지우기 (app/pii.py). 12/7 회의: 전화·이메일 거름, 학번·계좌 안 거름. 12/16: 지우고 다시 보여 주기."""
import pytest

from app import pii


def kinds(t):
    return [(f["type"], t[f["span"][0]:f["span"][1]]) for f in pii.find(t)]


@pytest.mark.parametrize("t", [
    "010-1234-5678", "01012345678", "010 1234 5678", "010.1234.5678", "011-123-4567",
    "+82 10-1234-5678", "02-123-4567", "02 1234 5678", "031-123-4567", "064 123 4567",
    "070-1234-5678", "0505-123-4567", "1588-1234",
])
def test_phone_found(t):
    assert kinds(f"연락은 {t} 로") == [("phone", t)]


@pytest.mark.parametrize("t", [
    "학번 202012345", "계좌 110-123-456789", "계좌 3333-01-1234567", "2026-03-01 시작", "2026.03.01",
    "20명이 3개월", "1999-01-01", "주민 900101", "12345678",
])
def test_not_phone(t):
    assert [k for k, _ in kinds(t)] == []


def test_email_and_sns():
    t = "메일 a.b@ex.com, 인스타: doo_dee, @mole_kim, 카톡 아이디 abc123"
    assert kinds(t) == [("email", "a.b@ex.com"), ("sns", "인스타: doo_dee"),
                        ("sns", "@mole_kim"), ("sns", "카톡 아이디 abc123")]
    assert kinds("인스타 계정 비공개, @ab") == []


@pytest.mark.parametrize("before,after", [
    ("문의는 010-1234-5678 로 주세요", "문의는 로 주세요"),
    ("메일 a@b.co 로 보내 주세요.", "메일 로 보내 주세요."),
    ("인스타: doo_dee 팔로우해요", "팔로우해요"),
    ("연락처(010-1234-5678)는 비밀", "연락처 는 비밀"),
    ("번호는 010-1234-5678.", "번호는."),
    ("010-1234-5678 / a@b.co / @mole_kim", "/ /"),
    ("첫 줄 010-1234-5678\n둘째 줄 a@b.co", "첫 줄\n둘째 줄"),
])
def test_strip(before, after):
    assert pii.strip(before) == after
    assert pii.find(pii.strip(before)) == []            # 지운 글엔 다시 안 걸림


@pytest.mark.parametrize("t", ["연락처 없는 글이에요.", "학번 202012345, 계좌 110-123-456789", "", None])
def test_strip_keeps_text_without_contact(t):
    assert pii.strip(t) == (t or "")
