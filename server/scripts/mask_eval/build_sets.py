"""큰 평가 세트 만들기 (사람이 정답을 안 씀).
   cd server && .venv/bin/python -m scripts.mask_eval.build_sets
   ① full_dev / full_test  : 학교 목록 전부 × 이름 모양 × 문장 틀. 정답은 목록의 지역으로 자동
   ② risky_dev / risky_test: Kiwi 사전에서 학교 이름이 들어간 낱말 전부 (도로·역·다리·낱말). 정답은 "그대로"
      ⚠️ Kiwi 가 아는 낱말이라 B(Kiwi)에 유리하다. 공공 도로명·역 목록을 받으면 source/ 에 넣고 여기 더함"""
import csv
import hashlib
import json
import pathlib
import re

from scripts import school_mask_compare as c

HERE = pathlib.Path(__file__).parent
CSV = c.schools.CSV_PATH


def batchim(word: str) -> bool:
    ch = word[-1]
    return "가" <= ch <= "힣" and (ord(ch) - 0xAC00) % 28 != 0


def rieul(word: str) -> bool:
    ch = word[-1]
    return "가" <= ch <= "힣" and (ord(ch) - 0xAC00) % 28 == 8


# 조사 짝: (받침 없을 때, 받침 있을 때)
JOSA = {"랑": ("랑", "이랑"), "를": ("를", "을"), "가": ("가", "이"), "와": ("와", "과"), "는": ("는", "은")}


def josa(word: str, key: str) -> str:
    if key == "로":
        return "로" if not batchim(word) or rieul(word) else "으로"
    if key in JOSA:
        return JOSA[key][batchim(word)]
    return key


# 문장 틀: {s} 자리에 학교 이름, {j:X} 는 앞말 받침에 맞춘 조사. dev 틀과 test 틀은 겹치지 않음
TEMPLATES = {
    "dev": ["{s} 축제 스태프", "{s}{j:에서} 열린 해커톤", "{s}{j:랑} 연합 동아리", "{s}{j:로} 편입했다",
            "{s}{j:를} 다니며 알바", "{s}생 멘토링", "{s} 앞 카페", "우리 학교({s}) 행사"],
    "test": ["{s}{j:가} 주최한 공모전", "{s}{j:와} 함께한 봉사", "{s}{j:는} 처음이었다", "{s}의 지원으로",
             "{s}까지 가서 촬영", "{s}생들과 스터디", "{s} 근처 원룸", "\"{s}\" 굿즈 판매"],
}


def fill(tpl: str, s: str) -> str:
    return re.sub(r"\{j:(.+?)\}", lambda m: josa(s, m.group(1)), tpl).replace("{s}", s)


def school_forms() -> list[tuple[str, str, str]]:
    """(학교 정식 이름, 쓴 모양, 모양 종류). 캠퍼스 줄(괄호)은 뺌."""
    rows = [r for r in csv.DictReader(open(CSV, encoding="utf-8-sig")) if "(" not in r["name"]]
    new = c.schools._aliases({r["name"]: r["region"] for r in rows})
    out = []
    for r in rows:
        n = r["name"]
        out.append((n, n, "정식"))
        if n.endswith("대학교"):
            out += [(n, n[:-2], "○○대"), (n, n[:-1], "○○대학"), (n, n[:-3] + " 대학교", "띄어 쓴 정식")]
        out += [(n, s, "줄임말 규칙") for s, src in new.items() if n in {x for x, _ in src}]
    return out


def region_of() -> dict[str, str]:
    return {r["name"]: r["region"] for r in csv.DictReader(open(CSV, encoding="utf-8-sig"))}


def build_full():
    regions = region_of()
    # 한 모양이 여러 학교(다른 지역)를 가리키면 정답을 못 정함 → 보류
    by_form: dict[str, set[str]] = {}
    for n, s, _ in school_forms():
        by_form.setdefault(re.sub(r"\s", "", s), set()).add(regions[n])
    for split, tpls in TEMPLATES.items():
        lines, seen = [], set()
        for n, s, kind in school_forms():
            if s in seen:                   # 두 학교가 같은 모양을 만들면 한 번만 (보류로 남음)
                continue
            seen.add(s)
            regs = by_form[re.sub(r"\s", "", s)]
            label = c.schools.region_label(regions[n])
            for t in tpls:
                if "{s}생" in t and kind not in ("○○대", "줄임말 규칙"):
                    continue                # "수원대학교생"은 안 씀, "수원대학생"은 "수원 대학생"과 헷갈림
                exp = fill(t, label) if len(regs) == 1 else "?"
                lines.append({"field": "one_liner", "text": fill(t, s), "expected": exp,
                              "note": kind if len(regs) == 1 else f"{kind} · 여러 학교가 같은 모양"})
        write(f"school_full_{split}.jsonl", lines)


def kiwi_words() -> dict[str, str]:
    import kiwipiepy_model
    p = pathlib.Path(kiwipiepy_model.get_model_path()) / "default.dict"
    out = {}
    for line in p.read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or "\t" not in line:
            continue
        w, tag = line.split("\t")[:2]
        out.setdefault(w, tag)
    return out


def risky_kind(w: str) -> str:
    if "·" in w:
        return "보류"                       # "경성대·부경대역" — 앞쪽은 실제로 학교 이름처럼 끊김
    if re.search(r"(병원|의료원|대학원|박물관|도서관|캠퍼스)$", w):
        return "보류"                       # 학교 시설 — 가릴지 지은 확인
    if re.search(r"(역|입구)$", w):
        return "역"
    if re.search(r"(대로|로|길)$", w):
        return "도로"
    if w.endswith("교"):
        return "다리"
    return "낱말"


RISKY_TPL = ["{w} 근처에서 봉사했다", "{w}에서 열린 행사 스태프"]


def build_risky():
    pat = re.compile("|".join(map(re.escape, sorted(c.NAMES, key=len, reverse=True))))
    hits = sorted(w for w in kiwi_words() if w not in c.NAMES and pat.search(w))
    split = {"dev": [], "test": []}
    for w in hits:                          # 낱말마다 dev/test 반씩 (해시로 고정)
        k = risky_kind(w)
        side = "dev" if int(hashlib.md5(w.encode()).hexdigest(), 16) % 2 == 0 else "test"
        for t in RISKY_TPL:
            split[side].append({"field": "one_liner", "text": t.format(w=w),
                                "expected": "?" if k == "보류" else None, "note": k})
    for side, lines in split.items():
        write(f"school_risky_{side}.jsonl", lines)


def write(name: str, lines: list[dict]):
    (HERE / name).write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in lines), encoding="utf-8")
    held = sum(x["expected"] == "?" for x in lines)
    print(f"{name}: {len(lines)}줄 (보류 {held})")


if __name__ == "__main__":
    build_full()
    build_risky()
