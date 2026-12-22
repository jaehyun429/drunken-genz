"""Claude API 호출 (공식 anthropic SDK). 실패를 '연결 문제'와 '모델 문제'로 나눈다 (CLAUDE.md 4장 '실패했을 때').
   12/19: 교수님이 연구실 GPU 서버를 서비스에도 쓰지 말라고 해서 vLLM(OpenAI 호환)에서 Claude API 로 옮겼다. 모델은 Sonnet 5.5 (재현님 결정)."""
from __future__ import annotations
import asyncio
import json
import logging
from dataclasses import dataclass
from pathlib import Path

import anthropic
from anthropic import AsyncAnthropic

from ..config import settings
from ..constants import LLM_FALLBACK_BETA, LLM_MAX_ATTEMPTS, LLM_MAX_TOKENS, LLM_RETRY_BACKOFF_S

log = logging.getLogger("llm")
PROMPT_DIR = Path(__file__).parent / "prompts"


class LLMConnectionError(Exception):
    """요청이 안 감·시간 초과·API 과부하. 앱에 '다시 시도' 버튼."""


class LLMModelError(Exception):
    """모델이 응답은 했지만 깨짐·형식 위반·거절. 다시 눌러도 안 되니 안내만."""


@dataclass
class LLMResult:
    data: dict
    model: str
    prompt_tokens: int | None
    completion_tokens: int | None
    attempts: int


def load_prompt(name: str) -> tuple[str, str]:
    """prompts/<name>.md 를 읽고 (버전, 본문) 반환. 첫 줄이 `version: vN` 이어야 한다 (CLAUDE.md 12장)."""
    text = (PROMPT_DIR / f"{name}.md").read_text(encoding="utf-8")
    first, _, body = text.partition("\n")
    assert first.startswith("version:"), f"{name}.md 첫 줄은 'version: vN'"
    return first.split(":", 1)[1].strip(), body.strip()


_client: AsyncAnthropic | None = None


def client() -> AsyncAnthropic:
    """키는 server/.env 또는 환경변수의 LLM_API_KEY 나 ANTHROPIC_API_KEY (config.py). 재시도는 아래에서 직접 센다 (max_retries=0)."""
    global _client
    if _client is None:
        s = settings()
        _client = AsyncAnthropic(api_key=s.llm_api_key or None, timeout=s.llm_timeout_s, max_retries=0)
    return _client


class _Refused(Exception):
    """대체 모델까지 거절 (stop_reason refusal)."""


class _Truncated(Exception):
    """max_tokens 에서 잘림."""


def classify(exc: Exception) -> type[Exception]:
    """anthropic 예외 → 연결 / 모델."""
    if isinstance(exc, (anthropic.APIConnectionError, anthropic.APITimeoutError)):
        return LLMConnectionError
    if isinstance(exc, anthropic.APIStatusError):
        # 429 한도, 529 과부하, 502~504 는 잠시 뒤 다시 하면 된다. 400·401·404·500 은 요청·키·모델 쪽
        return LLMConnectionError if exc.status_code in (429, 502, 503, 504, 529) else LLMModelError
    return LLMModelError


async def complete_json(system: str, user: str, schema: dict, *, max_tokens: int = LLM_MAX_TOKENS,
                        max_attempts: int = LLM_MAX_ATTEMPTS) -> LLMResult:
    """JSON 스키마 강제(output_config.format) + 재시도(기본 3회). 마지막 실패는 분류된 예외로 올린다.
       Sonnet 5.5 는 temperature·seed 를 받지 않아 같은 입력에도 답이 조금씩 다르다."""
    s = settings()
    output_config: dict = {"format": {"type": "json_schema", "schema": schema}}
    if s.llm_effort:
        output_config["effort"] = s.llm_effort
    last: Exception | None = None
    for attempt in range(1, max_attempts + 1):
        try:
            resp = await client().beta.messages.create(
                model=s.llm_model, max_tokens=max_tokens, system=system,
                messages=[{"role": "user", "content": user}],
                output_config=output_config,
                betas=[LLM_FALLBACK_BETA], fallbacks="default",   # 안전 분류기가 거절하면 서버가 대체 모델로 다시 돌림
            )
            if resp.stop_reason == "refusal":
                raise _Refused(getattr(resp.stop_details, "category", None) or "refusal")
            if resp.stop_reason == "max_tokens":
                raise _Truncated()
            raw = "".join(b.text for b in resp.content if b.type == "text")
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                # 사용자 글 원문이 섞일 수 있어 길이만 남긴다
                log.warning("LLM 응답이 JSON 아님 stop=%s len=%d", resp.stop_reason, len(raw))
                raise
            if not isinstance(data, dict):
                raise ValueError("JSON 최상위가 객체가 아님")
            u = resp.usage
            return LLMResult(data=data, model=resp.model or s.llm_model, attempts=attempt,
                             prompt_tokens=getattr(u, "input_tokens", None),
                             completion_tokens=getattr(u, "output_tokens", None))
        except Exception as e:  # noqa: BLE001 — 분류해서 다시 던짐
            last = e
            kind = classify(e)
            log.warning("LLM 실패 %d/%d %s: %s", attempt, max_attempts, kind.__name__, type(e).__name__)
            if attempt < max_attempts:
                await asyncio.sleep(LLM_RETRY_BACKOFF_S[min(attempt - 1, len(LLM_RETRY_BACKOFF_S) - 1)])
    assert last is not None
    raise classify(last)(f"{type(last).__name__}: {str(last)[:200]}") from last
