"""학교 이름 → "서울 소재 대학" (소윤, 익명 처리 ①). 목록은 db/seed/school_region.csv (name, region).
   공개 미리보기가 글 속 학교 이름을 찾아 넓힌 말을 제안하고, 남의 프로필(3주)이 학교 칸을 넓혀 보낼 때 쓴다.
   목록 파일이 없으면 아무것도 못 찾는다 (제안 없음). 줄임말은 "○○대학교" → "○○대"·"○○대학" 만 자동으로 만든다."""
from __future__ import annotations

import csv
import functools
import pathlib
import re

CSV_PATH = pathlib.Path(__file__).resolve().parents[3] / "db" / "seed" / "school_region.csv"


def _spaced(name: str) -> str:
    """띄어쓰기 섞여도 맞게. 단 마지막 "대학교/대학/대" 안에서는 띄어쓰기 안 받음
       ("수원대 학생회" 를 "수원대학" 으로 잡지 않게)."""
    i = name.rfind("대")
    head, tail = (name[:i], name[i:]) if i > 0 else (name, "")
    return r"\s*".join(map(re.escape, head)) + (r"\s*" + re.escape(tail) if tail else "")


@functools.cache
def _table() -> tuple[dict[str, str], re.Pattern | None]:
    """{이름(띄어쓰기 없앰): 지역}, 긴 이름부터 맞추는 정규식."""
    names: dict[str, str] = {}
    if CSV_PATH.exists():
        with open(CSV_PATH, encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                name, region = (r.get("name") or "").strip(), (r.get("region") or "").strip()
                if not name or not region:
                    continue
                for n in {name, re.sub(r"대학교$", "대", name), re.sub(r"대학교$", "대학", name)}:   # 수원대·수원대학(원)
                    names[re.sub(r"\s", "", n)] = region
    if not names:
        return {}, None
    alts = sorted(names, key=len, reverse=True)
    # 띄어쓰기 섞여도 찾게 ("수원 대학교"). 앞에 한글이 붙으면 안 맞춤 ("신서울대" 같은 다른 말)
    # 뒤는 조사("연세대에서")가 붙어도 맞추되, 학교가 아닌 흔한 말은 뺌: 서울대공원·경기대회·서울대입구·강남대로·국가대표·대상
    # ponytail: 빼는 말은 눈에 띈 것만. 잘못 잡히면 여기 하나씩 더함
    pat = "|".join(map(_spaced, alts))
    return names, re.compile(
        rf"(?<![가-힣A-Za-z])({pat})(?!공원|회|입구|로|표|상)(?![A-Za-z])"
        # 바로 뒤 캠퍼스 표기도 같이 넓힘: "(세종)", " 세종 캠퍼스", "글로벌캠" — 남기면 학교가 짐작됨
        r"(\s*\([^)]{1,10}\)|\s*[가-힣A-Za-z]{1,8}\s*캠(?:퍼스)?(?!프|핑|페인|코더))?"   # 여름캠프·캠핑은 캠퍼스 아님
        # 바뀐 말은 받침으로 끝나서("대학") 조사를 짝으로 바꿈. 조사 뒤가 한글이면(가방·가르침) 조사가 아님
        r"(?:(와|를|가|는|랑)(?=$|[^가-힣]|의))?")


# 받침 없는 말 뒤 조사 → 받침 있는 말 뒤 조사
_JOSA = {"와": "과", "를": "을", "가": "이", "는": "은", "랑": "이랑"}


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


def replace_schools(text: str | None) -> str | None:
    """글 속 학교 이름을 넓힌 말로 바꾼 글. 바꿀 게 없으면 None."""
    names, pat = _table()
    if not text or pat is None:
        return None
    out = pat.sub(lambda m: region_label(names[re.sub(r"\s", "", m.group(1))]) + _JOSA.get(m.group(3) or "", ""), text)
    return out if out != text else None
