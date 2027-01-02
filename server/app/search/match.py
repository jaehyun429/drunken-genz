"""찾아보기 검색의 글자 맞추기 (기능명세서 19장 POL-29). DB 없이 도는 순수 함수만.

   지은 12/17: 사용자가 친 글자 그대로 찾는다. 뜻이 비슷한 것("창업" ↔ "스타트업")은 MVP 에서 뺀다. 임베딩 안 씀.
   맞추는 규칙은 공식 활동 검색(activities.py)과 같다: 띄어쓰기 무시, 대소문자 무시, 검색어에 초성이 있으면 초성끼리.
   걸린 곳은 원래 글 기준 위치(start, end)로 돌려준다. 앱이 그 부분을 굵게 칠한다 (12/17 재현 결정).
   위치는 유니코드 글자 단위다 (파이썬 문자열 인덱스. JS 는 Array.from(text) 로 나눠서 쓴다)."""
from __future__ import annotations

import re

from ..constants import NO_SITUATION_CHIP, SEARCH_FIELD_WEIGHTS

_INITIALS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"


def has_initials(s: str) -> bool:
    return re.search(r"[ㄱ-ㅎ]", s) is not None


def _initial(ch: str) -> str:
    c = ord(ch)
    return _INITIALS[(c - 0xAC00) // 588] if 0xAC00 <= c <= 0xD7A3 else ch


def normalize(text: str, initials: bool = False) -> tuple[str, list[int]]:
    """(정리된 글자, 정리된 글자 i 가 원래 글의 몇 번째 글자인지). 띄어쓰기를 빼고 소문자로.
       initials 면 한글 음절을 초성으로 (db 함수 hangul_initials 와 같은 규칙)."""
    out: list[str] = []
    where: list[int] = []
    for i, ch in enumerate(text):
        if ch.isspace():
            continue
        ch = ch.lower()
        out.append(_initial(ch) if initials else ch)
        where.append(i)
    return "".join(out), where


def query_key(q: str) -> tuple[str, bool]:
    """검색어 → (맞출 글자, 초성 검색인지). "취ㅇ" 처럼 섞여 있어도 초성으로 맞춘다."""
    initials = has_initials(q)
    return normalize(q, initials)[0], initials


def spans(text: str, key: str, initials: bool) -> list[tuple[int, int]]:
    """text 안에서 key 가 걸린 곳들 (원래 글 기준 [start, end)). 겹치지 않게 앞에서부터."""
    if not text or not key:
        return []
    norm, where = normalize(text, initials)
    found, i = [], norm.find(key)
    while i >= 0:
        found.append((where[i], where[i + len(key) - 1] + 1))
        i = norm.find(key, i + len(key))
    return found


def _texts(card: dict, snap: dict):
    """검색하는 칸들: (칸 이름, 키, 글). 화면에 보이는 값으로 찾는다.
       - 역할은 흐린 뒤 카드에 보이는 값(card["role"]). 원래 직책으로 찾으면 넓혀 보여준 카드가 그 직책으로 걸려 흐린 뜻이 없어진다
       - 나머지는 공개 스냅샷(가림 처리가 끝난 값). 원본 experience 는 읽지 않는다
       - 넣지 않는 것: 기간·장소·학교명(흐리기 대상), 감정 칩, AI 태그 (명세 POL-29 대상 밖)"""
    yield "activity_name", None, card.get("activity_name")
    yield "role", None, card.get("role")
    yield "genre", None, snap.get("genre")
    for f in ("did_chips", "custom_chips", "situation_chips"):
        for chip in snap.get(f) or []:
            if chip != NO_SITUATION_CHIP:          # "상황 없음" 표시는 찾는 글이 아니다
                yield f, None, chip
    yield "one_liner", None, snap.get("one_liner")
    for f in ("did_notes", "situation_notes"):
        notes = snap.get(f)
        if isinstance(notes, dict):
            for chip, note in notes.items():
                yield f, chip, note


def card_matches(card: dict, snap: dict, key: str, initials: bool) -> list[dict]:
    """카드에서 걸린 곳 전부. 칸마다 {field, key, text, start, end}. key 는 보강글일 때 어느 칩의 보강인지."""
    out = []
    for field, k, text in _texts(card, snap):
        if not isinstance(text, str):
            continue
        for start, end in spans(text, key, initials):
            out.append({"field": field, "key": k, "text": text, "start": start, "end": end})
    return out


def rank_key(matches: list[dict]) -> tuple:
    """내용 일치 순서 (작을수록 앞). 가장 무거운 칸 → 그 칸에서 앞부분 일치 → 걸린 칸 수. 최신 공개 순은 부르는 쪽이 붙인다."""
    best = max(SEARCH_FIELD_WEIGHTS.get(m["field"], 1) for m in matches)
    prefix = any(m["start"] == 0 and SEARCH_FIELD_WEIGHTS.get(m["field"], 1) == best for m in matches)
    fields = len({(m["field"], m["key"], m["text"]) for m in matches})
    return (-best, not prefix, -fields)


def text_matches(field: str, text: str | None, key: str, initials: bool) -> list[dict]:
    """글 하나에서 걸린 곳 (공식 활동 이름, Q&A 문장)."""
    if not isinstance(text, str):
        return []
    return [{"field": field, "key": None, "text": text, "start": s, "end": e} for s, e in spans(text, key, initials)]
