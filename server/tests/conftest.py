import os, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
os.environ.setdefault("AUTH_DEV_BYPASS", "1")


# ---------- 응답 모양 검사 ----------
# 재현·소윤 API 의 2xx 응답을 app/responses.py 모델로 검사한다. 앱 타입(app-types/server-api.ts)이 실제 응답과 어긋나지 않게.
# 통합 테스트가 부르는 모든 요청에 자동으로 걸린다.
import re
import pytest

_RESPONSE_MODELS = [
    ("GET", r"/v1/cards", "CardList"),
    ("GET", r"/v1/cards/[0-9a-f-]+", "CardDetail"),
    ("POST", r"/v1/reactions", "ReactionOut"),
    ("POST", r"/v1/related", "RelatedOut"),
    ("POST", r"/v1/questions/regenerate", "BatchStarted"),
    ("POST", r"/v1/questions/retry", "BatchStarted"),
    ("POST", r"/v1/questions/[0-9a-f-]+/answer", "AnswerOut"),
    ("POST", r"/v1/analysis", "AnalysisOut"),
    ("POST", r"/v1/analysis/feedback", "FeedbackOut"),
    ("POST", r"/v1/analysis/criteria/retry", "CriteriaOut"),
    ("GET", r"/v1/activities/saved", "SavedActivitiesOut"),
    ("GET", r"/v1/activities/by-genre", "ActivityListOut"),
    ("POST", r"/v1/analysis/criteria/feedback", "CriteriaOut"),
    ("GET", r"/v1/activities/[^/]+/page", "ActivityPageOut"),
    ("PUT", r"/v1/activities/[^/]+/save", "ActivitySaveOut"),
    ("DELETE", r"/v1/activities/[^/]+/save", "ActivitySaveOut"),
    ("GET", r"/v1/search", "SearchOut"),
    # 소윤
    ("GET", r"/v1/activities/search", "ActivitySearch"),
    ("POST", r"/v1/pii-check", "PiiCheck"),
    ("POST", r"/v1/publish/preview", "PublishPreview"),
    ("POST", r"/v1/publish/confirm", "PublishConfirm"),
    ("POST", r"/v1/publish/unpublish", "Unpublish"),
    ("POST", r"/v1/publish/settings", "PublishSettings"),
    ("GET", r"/v1/publish/status/[0-9a-f-]+", "PublishStatus"),
    ("POST", r"/v1/qa", "CardQa"),
    ("PATCH", r"/v1/qa/[0-9a-f-]+", "CardQa"),
    ("DELETE", r"/v1/qa/[0-9a-f-]+", "QaDeleted"),
    ("POST", r"/v1/qa/[0-9a-f-]+/answer", "CardQa"),
    ("DELETE", r"/v1/qa/[0-9a-f-]+/answer", "CardQa"),
    ("POST", r"/v1/qa/[0-9a-f-]+/curious", "QaCurious"),
    ("DELETE", r"/v1/qa/[0-9a-f-]+/curious", "QaCurious"),
    ("POST", r"/v1/qa/[0-9a-f-]+/helpful", "QaHelpful"),
    ("POST", r"/v1/reports", "ReportOut"),
    ("PUT", r"/v1/cards/[0-9a-f-]+/help", "HelpOut"),
    ("DELETE", r"/v1/cards/[0-9a-f-]+/help", "HelpOut"),
    ("POST", r"/v1/cards/[0-9a-f-]+/help/reason", "HelpOut"),
    ("GET", r"/v1/cards/helped", "HelpedList"),
    ("GET", r"/v1/reach", "ReachOut"),
    ("GET", r"/v1/reports/[0-9a-f-]+", "DeletedReport"),
]
CHECKED_RESPONSES: list[str] = []


@pytest.fixture(autouse=True)
def _check_response_shapes(monkeypatch):
    from fastapi.testclient import TestClient
    from app import responses as R
    original = TestClient.request

    def request(self, method, url, *args, **kwargs):
        r = original(self, method, url, *args, **kwargs)
        path = str(url).split("?")[0]
        if 200 <= r.status_code < 300:
            for m, pattern, name in _RESPONSE_MODELS:
                if m == method.upper() and re.fullmatch(pattern, path):
                    getattr(R, name).model_validate(r.json())
                    CHECKED_RESPONSES.append(name)
                    break
        return r

    monkeypatch.setattr(TestClient, "request", request)
