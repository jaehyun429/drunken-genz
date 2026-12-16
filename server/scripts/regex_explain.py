"""학교 이름·연락처 정규식을 규칙별로 표로 보여 준다 (실제 코드 그대로 돌림).
   python scripts/regex_explain.py            → 규칙별 예시 표
   python scripts/regex_explain.py "내 글"   → 그 글이 어떻게 잡히는지 조각별로"""
import re
import sys

from app import pii
from app.publish import schools

# (규칙, 정규식 조각, 넣은 글, 왜 이렇게 되는지)
SCHOOL_RULES = [
    ("① 학교 이름 찾기", "(수원대학교|수원대학|수원대|...)", "수원대 학생회관", "목록에 있는 이름 + 줄임말(○○대, ○○대학)"),
    ("", "", "수원대학교 축제", "긴 이름부터 맞춰서 '수원대'+'학교'로 안 자름"),
    ("", "", "수원대학 축제", "'○○대학' 줄임말"),
    ("", "", "KAIST 연구실", "영문 이름도 목록에 있음"),
    ("② 띄어쓰기 허용", r"수\s*원\s*대학교", "수원 대학교 축제", "'대' 앞까지는 띄어써도 찾음"),
    ("", "", "수원대 학생회관", "'대' 뒤는 띄어쓰기 안 받음 → '수원대학'으로 안 잡힘"),
    ("③ 앞에 글자 붙으면 X", r"(?<![가-힣A-Za-z])", "신서울대 행사", "앞에 한글이 붙으면 다른 말"),
    ("④ 뒤에 흔한 말이면 X", r"(?!공원|회|입구|로|표|상)", "서울대공원 봉사", "서울대 + 공원"),
    ("", "", "경기대회 스태프", "경기대 + 회"),
    ("", "", "서울대입구역 카페", "서울대 + 입구"),
    ("", "", "서울대표 선발", "서울대 + 표"),
    ("⑤ 뒤 캠퍼스 같이 지움", r"(\s*\([^)]{1,10}\)", "고려대(세종) 축제", "괄호 안 10자까지"),
    ("", r"|\s*[가-힣A-Za-z]{1,8}\s*캠(?:퍼스)?)?", "고려대학교 세종 캠퍼스 축제", "이름 1~8자 + 캠/캠퍼스"),
    ("", "", "고려대 세종캠에서", "'캠' 줄임도"),
    ("", r"(?!프|핑|페인|코더)", "수원대 여름캠프 스태프", "캠프·캠핑·캠페인·캠코더는 캠퍼스 아님"),
    ("⑥ 조사 짝 맞추기", r"(와|를|가|는|랑)(?=$|[^가-힣]|의)", "수원대와 연합", "와 → 과 ('대학'은 받침 있음)"),
    ("", "", "수원대를 다니며", "를 → 을"),
    ("", "", "고려대가 주최", "가 → 이"),
    ("", "", "서울대는", "는 → 은"),
    ("", "", "고려대랑 같이", "랑 → 이랑"),
    ("", "", "연세대에서 했어요", "'에서'는 받침 상관없어서 그대로"),
    ("", "", "수원대가방", "'가' 뒤가 한글이면 조사 아님 → 그대로 붙음"),
    ("⑦ 지역 넣기", "", "서울대 축제", "목록의 지역 → '○○ 소재 대학'"),
    ("", "", "고려대 학생회", "캠퍼스가 여러 지역이면 목록에 '국내' → '국내 대학'"),
]

PII_RULES = [
    ("phone", r"(?:\+82|0)1[016789]…|(?:\+82|0)(?:2|[3-6][1-5]|70|50\d)…|1[568]\d\d-\d{4}", "010-1234-5678",
     "한국 전화번호 모양만 (12/7). 사이 - . 공백 허용"),
    ("", "", "02 123 4567", "지역번호, 띄어 써도"),
    ("", "", "1588-1234", "대표번호"),
    ("", "", "2026-03-01", "0으로 시작 안 함 → X (날짜)"),
    ("", "", "학번 202012345", "X (12/7: 학번은 안 거름)"),
    ("", "", "계좌 110-123-456789", "X (12/7: 계좌는 안 거름)"),
    ("email", r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", "a.b@ex.com", "아이디@도메인.영문2자+"),
    ("", "", "x@y", "점·도메인 없음 → X"),
    ("sns", r"(?<![A-Za-z0-9._%+-])@[A-Za-z0-9._]{3,30}", "@mole_kim", "@ + 3~30자"),
    ("", "", "@ab", "2자라 X"),
    ("", "", "a.b@ex.com", "이메일 안의 @는 앞 글자 붙어서 sns로 안 셈"),
    ("", r"(인스타|카톡|오픈채팅|디엠|dm…)\s*(아이디|id)?\s*:?\s*[A-Za-z0-9._-]{3,30}",
     "인스타: doo_dee", "SNS 이름 + 영문 아이디"),
    ("", "", "카톡 아이디 abc123", "'아이디' 붙어도"),
    ("", "", "인스타 계정 비공개", "뒤가 한글이라 X"),
]


def row(*cells):
    print("| " + " | ".join(str(c).replace("|", "\\|") for c in cells) + " |")


def school_result(t):
    out = schools.replace_schools(t)
    return "(안 바꿈)" if out is None else out


def pii_result(t):
    found = pii.find(t)
    return ", ".join(f"{f['type']}: {t[f['span'][0]:f['span'][1]]}" for f in found) or "(없음)"


def explain(text):
    names, pat = schools._table()
    print(f"\n## 학교: {text!r}\n")
    row("찾은 글자", "① 학교 이름", "⑤ 캠퍼스", "⑥ 조사", "지역", "바뀐 말")
    row(*["---"] * 6)
    ms = list(pat.finditer(text)) if pat else []
    for m in ms:
        name = re.sub(r"\s", "", m.group(1))
        new = schools.region_label(names[name]) + schools._JOSA.get(m.group(3) or "", "")
        row(m.group(0), m.group(1), m.group(2) or "-", m.group(3) or "-", names[name], new)
    if not ms:
        row("(못 찾음)", "", "", "", "", "")
    print(f"\n결과: {school_result(text)}")
    print(f"\n## 연락처: {text!r}\n")
    row("종류", "찾은 글자", "위치")
    row("---", "---", "---")
    for f in pii.find(text):
        row(f["type"], text[f["span"][0]:f["span"][1]], f"{f['span'][0]}~{f['span'][1]}")
    if not pii.find(text):
        row("(없음)", "", "")


def main():
    if len(sys.argv) > 1:
        for t in sys.argv[1:]:
            explain(t)
        return
    print("\n## 학교 이름 (server/app/publish/schools.py)\n")
    row("규칙", "정규식 조각", "넣은 글", "결과", "왜")
    row(*["---"] * 5)
    for rule, frag, t, why in SCHOOL_RULES:
        row(rule, f"`{frag}`" if frag else "", t, school_result(t), why)
    print("\n## 연락처 (server/app/pii.py)\n")
    row("종류", "정규식", "넣은 글", "결과", "왜")
    row(*["---"] * 5)
    for kind, frag, t, why in PII_RULES:
        row(kind, f"`{frag}`" if frag else "", t, pii_result(t), why)


if __name__ == "__main__":
    main()
