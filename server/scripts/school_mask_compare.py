"""학교·사람 이름 마스킹 평가 (설계: 노션 "학교·이름 마스킹 설계 (12/20)").
   python scripts/school_mask_compare.py              → dev (알고리즘은 이것만 보고 고침)
   python scripts/school_mask_compare.py --set test2  → test1·test2 (마지막에 한 번만. 보고 고치지 않음)
   python scripts/school_mask_compare.py --check-dict → 새 줄임말 겹침 검사
   --save 를 붙이면 mask_eval/results/<날짜>_<세트>.md 에 저장 (데이터 설명은 mask_eval/README.md)
   kiwipiepy·ko-pii 는 venv 에만: uv pip install --python .venv/bin/python kiwipiepy ko-pii
   12/20 A 로 정해서 app/publish/schools.py 에 옮김. "A 규칙" 은 그 코드를 그대로 부름.
   옮기기 전 "지금(옛 규칙)" 과 비교한 숫자는 mask_eval/results/ 의 12/20 파일들에 남아 있음.

   학교 = 사전 기반 개체 찾기 4단계. A·B 는 3단계(경계 확인)만 다르다.
     1 사전   2 후보 찾기   3 경계 확인 (A 규칙 / B Kiwi)   4 바꾸기"""
import contextlib
import datetime
import io
import json
import pathlib
import re
import subprocess
import sys
import time

from app.publish import schools

DATA = pathlib.Path(__file__).parent / "mask_eval"

# ── 1단계: 사전 — app/publish/schools.py 것을 그대로 씀 (A 로 정해서 12/20 옮김) ─────────
NAMES, FULL, DROPPED = schools._dictionary()


# ── 2단계: 후보 찾기 — 경계는 안 봄 ─────────────────────────────
# 긴 이름 먼저, 안 겹치게. 띄어쓰기는 정식 이름에만 ("서울 대치동" 은 후보도 안 됨)
# ponytail: 후보가 3단계에서 떨어지면 그 자리의 더 짧은 후보는 다시 안 봄. 문제 되는 글이 나오면 그때 바꿈
_CAND = re.compile("|".join(schools._spaced(n) if n in FULL else re.escape(n)
                            for n in sorted(NAMES, key=len, reverse=True)))


def candidates(text: str) -> list[tuple[int, int]]:
    return [m.span() for m in _CAND.finditer(text)]


# ── 3단계: 경계 확인 ──────────────────────────────────────────
_CAMPUS = r"\s*\([^)]{1,10}\)|\s*[가-힣A-Za-z]{1,8}\s*캠(?:퍼스)?(?!프|핑|페인|코더)"
_JOSA_RE = r"에서|에게|이랑|까지|부터|으로|와|과|를|을|가|이|는|은|랑|에|의|로|도|만"
# 오른쪽에 올 수 있는 말 = 되는 말 목록: 캠퍼스 → 생(들) → 조사 → 그 뒤는 끝·공백·문장부호
_TAIL = re.compile(rf"({_CAMPUS})?(생들?)?({_JOSA_RE})?(?=$|[^가-힣A-Za-z])")


def _left_ok(text: str, s: int) -> bool:
    return s == 0 or not re.match(r"[가-힣A-Za-z]", text[s - 1])


_kiwi = None


def kiwi():
    global _kiwi
    if _kiwi is None:
        from kiwipiepy import Kiwi
        _kiwi = Kiwi()
    return _kiwi


def kiwi_ctx(text: str):
    toks = kiwi().tokenize(text)
    return {t.start for t in toks}, {t.end: t for t in toks}, {t.start: t for t in toks}


def boundary_b(text: str, s: int, e: int, ctx) -> re.Match | None:
    starts, ends, by_start = ctx
    if not _left_ok(text, s) or s not in starts or e not in ends:   # Kiwi 가 자른 단어 경계와 맞아야 함
        return None
    nxt = by_start.get(e)
    if nxt and (nxt.tag.startswith("N") or (nxt.tag == "XSN" and nxt.form != "생")):
        return None                                                    # 바로 뒤에 명사가 붙음
    return _TAIL.match(text, e) or re.compile("").match(text, e)       # 경계는 Kiwi 가 봤으니 꼬리는 없어도 됨


# ── 4단계: 바꾸기 ─────────────────────────────────────────────
_JOSA = {"와": "과", "를": "을", "가": "이", "는": "은", "랑": "이랑", "로": "으로"}   # 받침 있는 "대학" 뒤로


def mask(text: str, boundary, ctx=None) -> str | None:
    out, last = [], 0
    for s, e in candidates(text):
        tail = boundary(text, s, e, ctx)
        if tail is None:
            continue
        g = tail.groups() if tail.re.groups else (None, None, None)
        label = schools.region_label(NAMES[re.sub(r"\s", "", text[s:e])])
        josa = g[2] or ""
        out += [text[last:s], label, g[1] or "", josa if g[1] else _JOSA.get(josa, josa)]
        last = tail.end()
    if not out:
        return None
    out.append(text[last:])
    return "".join(out)


METHODS = {
    "A 규칙 (schools.py)": schools.replace_schools,
    "B Kiwi": lambda t: mask(t, boundary_b, kiwi_ctx(t)),
}

# ── 사람 이름 ────────────────────────────────────────────────
_SURNAMES = set("김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용")
_TITLE = r"선배|후배|팀장|회장|교수|대리|과장|부장|형|언니|오빠|누나|씨|쌤|선생"
_RULE1 = re.compile(rf"(?<![가-힣])([가-힣]{{1,3}})\s?(?:{_TITLE})")          # 이름 + 호칭
_RULE2 = re.compile(r"(?<![가-힣])([가-힣]{2,3})(?=이랑|이가|이는|이도|이 덕분)")  # 받침 이름 + 이랑·이가


def names_rule(text: str) -> list[str]:
    out = [m.group(1) for m in _RULE1.finditer(text) if len(m.group(1)) > 1 or m.group(1) in _SURNAMES]
    return out + [m.group(1) for m in _RULE2.finditer(text) if m.group(1) not in out]


_PLACE_HINT = re.compile(r"(동|구|시|도|역|군|읍|면|리)$")
_REGIONS = set(NAMES.values()) | {"서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종", "판교", "해운대"}


def names_kiwi(text: str) -> list[str]:
    out = [t.form for t in kiwi().tokenize(text)
           if t.tag == "NNP" and t.form not in NAMES and t.form not in _REGIONS and not _PLACE_HINT.search(t.form)]
    return [f[:-1] if len(f) >= 3 and f.endswith("이") else f for f in out]   # "지훈이" → 지훈 (부르는 말 이)


def names_kopii(text: str) -> list[str]:
    import ko_pii
    return [d.text for d in ko_pii.detect_all(text) if d.label == "PERSON"]


NAME_METHODS = {"규칙 (성씨+호칭)": names_rule, "Kiwi NNP": names_kiwi, "ko-pii": names_kopii}


# ── 평가 ────────────────────────────────────────────────────
def load(name: str) -> list[dict]:
    return [json.loads(x) for x in (DATA / name).read_text(encoding="utf-8").splitlines() if x.strip()]


def row(*c):
    print("| " + " | ".join(str(x).replace("|", "\\|") for x in c) + " |")


def timed(fn, texts, n=50) -> float:
    n = max(1, min(n, 3000 // len(texts)))         # 큰 세트는 한 번만
    t = time.perf_counter()
    for _ in range(n):
        for x in texts:
            fn(x)
    return (time.perf_counter() - t) / (n * len(texts)) * 1000


def upper95(k: int, n: int) -> float:
    """틀린 비율의 95% 위쪽 끝 (Wilson). 0/200 이어도 "0%" 가 아니라 "1.9% 이하"라고 말하려고."""
    if n == 0:
        return 0.0
    z, p = 1.96, k / n
    return min(1.0, (p + z * z / (2 * n) + z * ((p * (1 - p) + z * z / (4 * n)) / n) ** 0.5) / (1 + z * z / n))


BIG = 300   # 이보다 크면 글마다 표 대신 "틀린 종류별 묶음"만


def eval_schools(rows):
    scored = [r for r in rows if r["expected"] != "?"]
    held = [r for r in rows if r["expected"] == "?"]
    score = {k: {"맞음": 0, "잘못 바꿈": 0, "못 잡음": 0} for k in METHODS}
    wrong = {k: [] for k in METHODS}
    table = []
    for r in scored:
        cells, any_wrong = [], False
        for k, fn in METHODS.items():
            got = fn(r["text"])
            kind = "맞음" if got == r["expected"] else ("못 잡음" if got is None else "잘못 바꿈")
            score[k][kind] += 1
            if kind != "맞음":
                wrong[k].append((r, kind, got))
            any_wrong |= kind != "맞음"
            cells.append({"맞음": "✅", "잘못 바꿈": "❌", "못 잡음": "⬜"}[kind] + ("" if kind == "맞음" else f" {got or ''}"))
        if any_wrong:
            table.append((r, cells))

    print(f"\n## 학교 — 합계 (채점 {len(scored)}개, 보류 {len(held)}개)\n")
    n_change = sum(r["expected"] is not None for r in scored)
    n_keep = len(scored) - n_change
    row("방법", "맞음", "잘못 바꿈 (오탐)", "못 잡음 (미탐)", "오탐 95% 위쪽", "미탐 95% 위쪽", "글 1개 속도")
    row(*["---"] * 7)
    texts = [r["text"] for r in rows]
    for k, fn in METHODS.items():
        sc = score[k]
        fp = sum(1 for r, kind, _ in wrong[k] if kind == "잘못 바꿈")
        fn_ = sc["못 잡음"]
        row(k, f"{sc['맞음']} ({sc['맞음'] / len(scored):.1%})", fp, fn_,
            f"{upper95(fp, len(scored)):.1%}", f"{upper95(fn_, n_change):.1%}" if n_change else "-",
            f"{timed(fn, texts):.3f}ms")
    print(f"\n(바꿔야 하는 글 {n_change}개, 그대로 둬야 하는 글 {n_keep}개)")

    if len(scored) <= BIG:
        print("\n## 학교 — 틀린 글 (A·B 중 하나라도 틀린 것)\n")
        row("넣은 글", "맞는 결과", *METHODS, "메모")
        row(*["---"] * (3 + len(METHODS)))
        for r, cells in table:
            row(r["text"], r["expected"] or "(그대로)", *cells, r["note"])
    else:
        for k in METHODS:
            groups: dict[tuple, list] = {}
            for r, kind, got in wrong[k]:
                groups.setdefault((kind, r["note"]), []).append((r, got))
            print(f"\n## 학교 — {k} 틀린 종류 ({len(wrong[k])}개)\n")
            row("종류", "메모", "개수", "예")
            row(*["---"] * 4)
            for (kind, note), xs in sorted(groups.items(), key=lambda g: -len(g[1]))[:15]:
                ex = " / ".join(f"{r['text']} → {got or '(그대로)'}" for r, got in xs[:2])
                row(kind, note, len(xs), ex)

    print(f"\n## 학교 — 보류 {len(held)}개 (정답 안 정해짐, 채점 안 함)\n")
    row("넣은 글", *METHODS, "메모")
    row(*["---"] * (2 + len(METHODS)))
    for r in held[:20]:
        row(r["text"], *[fn(r["text"]) or "(그대로)" for fn in METHODS.values()], r["note"])
    if len(held) > 20:
        print(f"\n… 외 {len(held) - 20}개")


def eval_names(rows):
    print(f"\n## 사람 이름 ({len(rows)}개)\n")
    row("넣은 글", "맞는 결과", *NAME_METHODS, "메모")
    row(*["---"] * (3 + len(NAME_METHODS)))
    tot = {k: {"맞은 글": 0, "더 잡음": 0, "놓침": 0} for k in NAME_METHODS}
    for r in rows:
        want, cells = set(r["names"]), []
        for k, fn in NAME_METHODS.items():
            got = set(fn(r["text"]))
            tot[k]["맞은 글"] += got == want
            tot[k]["더 잡음"] += len(got - want)
            tot[k]["놓침"] += len(want - got)
            cells.append(("✅ " if got == want else "❌ ") + (", ".join(sorted(got)) or "-"))
        row(r["text"], ", ".join(r["names"]) or "-", *cells, r["note"])
    texts = [r["text"] for r in rows]
    print("\n| 방법 | 맞은 글 | 더 잡음 (오탐) | 놓침 (미탐) | 글 1개 속도 |\n| --- | --- | --- | --- | --- |")
    for k, fn in NAME_METHODS.items():
        t = tot[k]
        row(k, f"{t['맞은 글']}/{len(rows)}", t["더 잡음"], t["놓침"], f"{timed(fn, texts, 20):.3f}ms")


def check_dict():
    """줄임말 규칙·직접 목록으로 생긴 이름 중 겹치는 것 / 짧은 것. 소윤이 보고 넣을지 정함."""
    import csv
    rows = {re.sub(r"\s", "", r["name"]) for r in csv.DictReader(open(schools.CSV_PATH, encoding="utf-8-sig"))}
    plain = rows | {re.sub(r"대학교$", "대", n) for n in rows} | {re.sub(r"대학교$", "대학", n) for n in rows}
    new = {n for n in NAMES if n not in plain and not n.startswith("국립")}
    print(f"\n## 규칙·직접 목록 줄임말 {len(new)}개\n\n{', '.join(sorted(new))}")
    print(f"\n## 두 학교가 겹쳐서 뺀 줄임말 ({len(DROPPED)}개)\n")
    row("줄임말", "학교")
    row("---", "---")
    for a, src in sorted(DROPPED.items()):
        row(a, ", ".join(f"{n}({r})" for n, r in sorted(src)))
    # Kiwi 일반 명사 검사는 처음 보는 말도 일반 명사로 봐서 못 씀 (12/20 해 봄). 짧을수록 다른 말과 겹침 → 3글자 이하를 봄
    short = [a for a in sorted(new) if len(a) <= 3]
    print(f"\n## 3글자 이하 줄임말 — 다른 말과 겹칠 수 있음 ({len(short)}개)\n\n{', '.join(short)}")


def main():
    if "--check-dict" in sys.argv:
        return check_dict()
    which = sys.argv[sys.argv.index("--set") + 1] if "--set" in sys.argv else "dev"
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        t = time.perf_counter()
        kiwi().tokenize("준비")
        print(f"세트: {which} · Kiwi 처음 로딩 {time.perf_counter() - t:.1f}초")
        eval_schools(load(f"school_{which}.jsonl"))
        if (DATA / f"name_{which}.jsonl").exists():
            eval_names(load(f"name_{which}.jsonl"))
    print(buf.getvalue())
    if "--save" in sys.argv:                       # 어떤 코드·사전으로 돌린 결과인지 맨 위에 남김
        git = lambda *a: subprocess.run(["git", *a], capture_output=True, text=True).stdout.strip()
        dirty = " (커밋 안 한 변경 있음)" if git("status", "--porcelain", "--", str(DATA.parent)) else ""
        head = (f"# 마스킹 평가 결과 — {which}\n\n- 돌린 날: {datetime.date.today()}\n"
                f"- 브랜치·커밋: {git('branch', '--show-current')} @ {git('rev-parse', '--short', 'HEAD')}{dirty}\n"
                f"- 학교 사전: {len(NAMES)}개 이름 (겹쳐서 뺀 줄임말 {len(DROPPED)}개)\n\n")
        out = DATA / "results" / f"{datetime.date.today()}_{which}.md"
        out.parent.mkdir(exist_ok=True)
        out.write_text(head + buf.getvalue(), encoding="utf-8")
        print(f"저장: {out}")


if __name__ == "__main__":
    main()
