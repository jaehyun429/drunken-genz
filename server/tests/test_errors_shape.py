"""FastAPI 기본 입력 검사(422)도 우리 에러 형식 400 VALIDATION_FAILED 로 (하영님 12/22)."""
import uuid

import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(settings(), "auth_dev_bypass", True)
    return TestClient(app)


def test_body_validation_is_our_error_shape(client):
    r = client.post("/v1/pii-check", json={"text": 3, "secret": "사용자 글"}, headers={"Authorization": f"Bearer dev:{uuid.uuid4()}"})
    assert r.status_code == 400
    body = r.json()
    assert set(body) == {"error"} and body["error"]["code"] == "VALIDATION_FAILED"
    assert body["error"]["details"]["fields"][0]["field"] == "body.text"
    assert "사용자 글" not in r.text and "input" not in r.text      # 보낸 값은 돌려주지 않는다


def test_missing_body_is_our_error_shape(client):
    r = client.post("/v1/pii-check", headers={"Authorization": f"Bearer dev:{uuid.uuid4()}"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "VALIDATION_FAILED"
