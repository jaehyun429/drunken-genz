"""학교 이름 → "서울 소재 대학" (소윤, 익명 처리 ①). 목록은 db/seed/school_region.csv (name, region).
   공개 미리보기가 글 속 학교 이름을 찾아 넓힌 말을 제안하고, 남의 프로필(3주)이 학교 칸을 넓혀 보낼 때 쓴다.
   목록 파일이 없으면 아무것도 못 찾는다 (제안 없음).

   12/20 A안(규칙 보강)으로 바꿈 — 비교·평가는 노션 "학교 이름 마스킹 정리 (12/20)", scripts/school_mask_compare.py
     1 사전: 정식 이름 + ○○대·○○대학 + 줄임말 규칙(여대·외대·과기대·공대·교대·한국 뗀 줄임말·시립대·국립) + 직접 목록
     2 후보: 긴 이름 먼저. 띄어쓰기는 정식 이름에만 ("서울 대치동"을 "서울대"로 안 봄)
     3 경계: 앞에 글자가 붙으면 X, 뒤에는 "되는 말"(캠퍼스·생·조사)만 ("세종대왕"·"인천대교" 안 바꿈)
     4 바꾸기: 지역 라벨 + 캠퍼스 같이 지움 + 조사 받침 맞춤"""
from __future__ import annotations

import csv
import functools
import pathlib
import re

CSV_PATH = pathlib.Path(__file__).resolve().parents[3] / "db" / "seed" / "school_region.csv"

# 줄임말 규칙: 정식 이름 끝 → 줄임말 끝 (서울교대 — "교대" 혼자는 안 생김)
_AUTO = [("여자대학교", "여대"), ("외국어대학교", "외대"), ("과학기술대학교", "과기대"), ("공과대학교", "공대"),
         ("교육대학교", "교대")]
# 규칙으로 안 되는 흔한 줄임말. 연대·이대·홍대·건대·숙대·고대처럼 다른 뜻이 있는 두 글자 줄임말은 안 넣음 (12/20)
_MANUAL = {"카이스트": "대전", "포스텍": "경북", "지스트": "광주", "디지스트": "대구", "유니스트": "울산",
           "한기대": "충남", "한체대": "서울", "한예종": "서울"}
# 조사처럼 보이는 길 이름. 경험 글엔 도로 이름이 드물어서 흔한 것만 둠 (12/20 소윤: 도로 오탐은 안 막음)
_EXCEPT = ("강남대로", "세종대로")


def _spaced(name: str) -> str:
    """띄어쓰기 섞여도 맞게. 단 마지막 "대학교/대학/대" 안에서는 띄어쓰기 안 받음
       ("수원대 학생회" 를 "수원대학" 으로 잡지 않게)."""
    i = name.rfind("대")
    head, tail = (name[:i], name[i:]) if i > 0 else (name, "")
    return r"\s*".join(map(re.escape, head)) + (r"\s*" + re.escape(tail) if tail else "")


def _aliases(base: dict[str, str]) -> dict[str, set[tuple[str, str]]]:
    """줄임말 규칙으로 만든 {줄임말: {(정식 이름, 지역)}}. 두 학교 이상이면 겹침."""
    out: dict[str, set] = {}
    for n, region in base.items():
        if not n.endswith("대학교"):
            continue
        short = [n[: -len(long)] + s for long, s in _AUTO if n.endswith(long)]
        if n.startswith("한국") and len(n) > 5:          # 한국항공대학교 → 항공대
            short.append(n[2:-2])
        if n.endswith("시립대학교"):                      # 서울시립대학교 → 시립대
            short.append("시립대")
        for s in short:
            out.setdefault(s, set()).add((n, region))
    return out


def _dictionary() -> tuple[dict[str, str], frozenset[str], dict]:
    """{이름(띄어쓰기 없앰): 지역}, 띄어쓰기를 허용할 정식 이름, 두 학교가 겹쳐서 뺀 줄임말."""
    rows: dict[str, str] = {}
    if CSV_PATH.exists():
        with open(CSV_PATH, encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                name, region = (r.get("name") or "").strip(), (r.get("region") or "").strip()
                if name and region:
                    rows[re.sub(r"\s", "", name)] = region
    names = dict(rows)
    for n, region in rows.items():                       # 수원대·수원대학(원)
        for short in (re.sub(r"대학교$", "대", n), re.sub(r"대학교$", "대학", n)):
            names.setdefault(short, region)
    full = frozenset(n for n in names if n.endswith("대학교") or not n.endswith(("대", "대학")))
    dropped = {}
    for s, src in _aliases(rows).items():
        if s in names:
            continue
        if len({x for x, _ in src}) > 1:                 # 어느 학교인지 몰라서 뺌
            dropped[s] = src
        else:
            names[s] = next(iter(src))[1]
    for n, region in list(names.items()):
        if n.endswith("대") and not n.startswith("국립"):
            names.setdefault("국립" + n, region)          # 국립공주대
    if rows:
        names.update(_MANUAL)
    return names, full, dropped


_CAMPUS = r"\s*\([^)]{1,10}\)|\s*[가-힣A-Za-z]{1,8}\s*캠(?:퍼스)?(?!프|핑|페인|코더)"   # 여름캠프·캠핑은 캠퍼스 아님
_JOSA_RE = r"에서|에게|이랑|까지|부터|으로|와|과|를|을|가|이|는|은|랑|에|의|로|도|만"


@functools.cache
def _table() -> tuple[dict[str, str], re.Pattern | None]:
    """{이름: 지역}, 학교 이름을 찾는 정규식.
       묶음: 1 이름, 2 캠퍼스, 3 생(들)·대학원의 원, 4 조사"""
    names, full, _ = _dictionary()
    if not names:
        return {}, None
    alts = "|".join(_spaced(n) if n in full else re.escape(n) for n in sorted(names, key=len, reverse=True))
    excepts = "|".join(map(re.escape, _EXCEPT))
    return names, re.compile(
        rf"(?<![가-힣A-Za-z])(?!{excepts})({alts})"
        rf"({_CAMPUS})?"                                  # 남기면 학교가 짐작됨 → 같이 넓힘
        r"(생들?|(?<=대학)원)?"                            # 서울대생·숭실대생들, 수원대학원
        rf"({_JOSA_RE})?"
        r"(?=$|[^가-힣A-Za-z])")                          # 뒤가 글자면 다른 말 (세종대왕·인천대교·체육대회)


# 받침 없는 말 뒤 조사 → 받침 있는 말("대학") 뒤 조사
_JOSA = {"와": "과", "를": "을", "가": "이", "는": "은", "랑": "이랑", "로": "으로"}


def region_label(region: str) -> str:
    """캠퍼스가 여러 지역인 학교(고려대 서울·세종)는 목록에 "국내"로 들어 있음 → "국내 대학"."""
    return "국내 대학" if region == "국내" else f"{region} 소재 대학"


def broaden_school(name: str | None) -> str | None:
    """프로필 학교 칸 → "서울 소재 대학". 목록에 없으면 None (그대로 보내지 않음)."""
    if not name:
        return None
    names, _ = _table()
    region = names.get(re.sub(r"\s", "", name))
    return region_label(region) if region else None


def _sub(names: dict[str, str], m: re.Match) -> str:
    suffix, josa = m.group(3) or "", m.group(4) or ""
    return region_label(names[re.sub(r"\s", "", m.group(1))]) + suffix + (josa if suffix else _JOSA.get(josa, josa))


def replace_schools(text: str | None) -> str | None:
    """글 속 학교 이름을 넓힌 말로 바꾼 글. 바꿀 게 없으면 None."""
    names, pat = _table()
    if not text or pat is None:
        return None
    out = pat.sub(lambda m: _sub(names, m), text)
    return out if out != text else None
