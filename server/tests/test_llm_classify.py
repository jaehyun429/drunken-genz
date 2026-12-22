import json, httpx, anthropic, pytest
from types import SimpleNamespace as NS
from app.llm import client as lc
from app.llm.client import classify, complete_json, LLMConnectionError, LLMModelError


def _status(code):
    req = httpx.Request("POST", "https://api.anthropic.com/v1/messages")
    return anthropic.APIStatusError("x", response=httpx.Response(code, request=req), body=None)


def test_connection_errors():
    req = httpx.Request("POST", "http://x")
    assert classify(anthropic.APIConnectionError(request=req)) is LLMConnectionError
    assert classify(anthropic.APITimeoutError(request=req)) is LLMConnectionError
    for code in (429, 503, 529):
        assert classify(_status(code)) is LLMConnectionError


def test_model_errors():
    assert classify(_status(400)) is LLMModelError
    assert classify(_status(401)) is LLMModelError
    assert classify(_status(500)) is LLMModelError
    assert classify(json.JSONDecodeError("x", "{", 0)) is LLMModelError


class _FakeClient:
    """client().beta.messages.create 자리에 넣는 가짜. 받은 인자를 남긴다."""
    def __init__(self, *responses):
        self.responses, self.calls = list(responses), []
        self.beta = NS(messages=NS(create=self._create))

    async def _create(self, **kw):
        self.calls.append(kw)
        return self.responses.pop(0)


def _resp(text, stop="end_turn"):
    return NS(stop_reason=stop, stop_details=None, model="claude-sonnet-5-5",
              content=[NS(type="thinking", thinking=""), NS(type="text", text=text)],
              usage=NS(input_tokens=10, output_tokens=5))


@pytest.fixture(autouse=True)
def _no_sleep(monkeypatch):
    async def nop(_):
        return None
    monkeypatch.setattr(lc.asyncio, "sleep", nop)


async def test_reads_text_block_and_sends_schema_without_sampling(monkeypatch):
    fake = _FakeClient(_resp('{"a": 1}'))
    monkeypatch.setattr(lc, "client", lambda: fake)
    out = await complete_json("sys", "user", {"type": "object"})
    assert out.data == {"a": 1} and out.prompt_tokens == 10 and out.attempts == 1
    kw = fake.calls[0]
    assert kw["output_config"]["format"] == {"type": "json_schema", "schema": {"type": "object"}}
    assert kw["system"] == "sys" and kw["fallbacks"] == "default"
    assert "temperature" not in kw and "seed" not in kw     # Sonnet 5.5 는 받지 않는다


async def test_refusal_and_truncation_are_model_errors(monkeypatch):
    refuse = _FakeClient(_resp("", "refusal"), _resp("", "refusal"))
    monkeypatch.setattr(lc, "client", lambda: refuse)
    with pytest.raises(LLMModelError):
        await complete_json("s", "u", {}, max_attempts=2)
    monkeypatch.setattr(lc, "client", lambda: _FakeClient(_resp('{"a":', "max_tokens")))
    with pytest.raises(LLMModelError):
        await complete_json("s", "u", {}, max_attempts=1)


async def test_retries_then_succeeds(monkeypatch):
    fake = _FakeClient(_resp("not json"), _resp('{"ok": true}'))
    monkeypatch.setattr(lc, "client", lambda: fake)
    out = await complete_json("s", "u", {})
    assert out.data == {"ok": True} and out.attempts == 2
