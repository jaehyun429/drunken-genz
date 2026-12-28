"""패턴 문장들 → 선택 기준 문장 두 개 (ANA-01-④, 기능명세서 15장). DB 를 모르는 순수 부분.
   나만 보기용(private)은 본 것을 묶은 문장, 공개용(public)은 같은 내용을 무엇을 보고 고르는지의 말로 다시 쓴 문장 (PRD 7.1 톤 5번).
   TODO(기획): 두 문장의 뜻·말투·길이가 명세에 없어 12/28 에 임시로 정했다. 공개용이 어디에 공개되는지도 미정이라 서버는 만들어 주기만 한다.
   입력은 본인의 패턴 문장뿐이다 (POL-07). 사용자가 고친 문장은 넣지 않는다."""
from __future__ import annotations
import logging
from dataclasses import dataclass

from ..constants import (ANALYSIS_AVOID_PROMPT_MAX, ANALYSIS_BLOCK_SIMILARITY, ANALYSIS_CRITERIA_MAX, ANALYSIS_CRITERIA_PROMPT,
                         ANALYSIS_LLM_ATTEMPTS)
from ..llm.client import complete_json, load_prompt
from . import filters

log = logging.getLogger("analysis")

OUTPUT_SCHEMA = {"type": "object", "additionalProperties": False, "required": ["private", "public"],
                 "properties": {"private": {"type": "string"}, "public": {"type": "string"}}}


@dataclass
class Criteria:
    private: str | None
    public: str | None
    model: str | None = None
    prompt_version: str | None = None


def build_messages(patterns: list[tuple[str, bool]], rejected: list[str]) -> tuple[str, str, str]:
    """(prompt_version, system, user). patterns 는 (문장, 맞아요 여부)."""
    version, system = load_prompt(ANALYSIS_CRITERIA_PROMPT)
    system = system.replace("{text_max}", str(ANALYSIS_CRITERIA_MAX))
    user = "## 패턴 문장\n" + "\n".join(f"- {t}{' (맞아요)' if ok else ''}" for t, ok in patterns)
    if rejected:
        user += "\n\n## 만들지 않을 문장\n" + "\n".join(f"- {t}" for t in rejected[-ANALYSIS_AVOID_PROMPT_MAX:])
    return version, system, user


def check(text, rejected: list[str]) -> str | None:
    """받은 문장을 다듬고 거른다. 못 쓰면 None (길이, 금지 표현, 말투, 아니에요 한 문장과 닮음)."""
    t = filters.clean(text)
    if not t or len(t) > ANALYSIS_CRITERIA_MAX or filters.text_reason(t) is not None:
        return None
    if any(filters.alike(t, r) >= ANALYSIS_BLOCK_SIMILARITY for r in rejected):
        return None
    return t


async def find_criteria(patterns: list[tuple[str, bool]], rejected: list[str]) -> Criteria:
    """LLM 한 번. 기준을 못 찾았거나 걸러지면 그 칸은 None. 연결/모델 예외는 그대로 올린다.
       나만 보기 문장이 없으면 공개용도 내지 않는다 (공개용만 있으면 무엇을 다시 쓴 것인지 알 수 없다)."""
    version, system, user = build_messages(patterns, rejected)
    result = await complete_json(system, user, OUTPUT_SCHEMA, max_attempts=ANALYSIS_LLM_ATTEMPTS)
    private = check(result.data.get("private"), rejected)
    public = check(result.data.get("public"), rejected) if private else None
    log.info("선택 기준 문장: 패턴 %d개 → 나만 보기 %s, 공개용 %s", len(patterns), bool(private), bool(public))
    return Criteria(private=private, public=public, model=result.model, prompt_version=version)
