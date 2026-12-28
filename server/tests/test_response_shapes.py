"""app/responses.py 가 라우터에 붙어서 앱 타입에 나오는지."""
from app.main import app


def test_my_endpoints_declare_response_models():
    paths = app.openapi()["paths"]
    want = {("/v1/cards", "get"): "CardList", ("/v1/cards/{experience_id}", "get"): "CardDetail",
            ("/v1/reactions", "post"): "ReactionOut", ("/v1/related", "post"): "RelatedOut",
            ("/v1/analysis", "post"): "AnalysisOut", ("/v1/analysis/feedback", "post"): "FeedbackOut",
            ("/v1/analysis/criteria/retry", "post"): "CriteriaOut", ("/v1/analysis/criteria/feedback", "post"): "CriteriaOut",
            ("/v1/activities/by-genre", "get"): "ActivityListOut",
            ("/v1/questions/{question_id}/answer", "post"): "AnswerOut",
            ("/v1/questions/regenerate", "post"): "BatchStarted", ("/v1/questions/retry", "post"): "BatchStarted",
            ("/v1/search", "get"): "SearchOut",
            ("/v1/activities/saved", "get"): "SavedActivitiesOut", ("/v1/activities/{activity_id}/page", "get"): "ActivityPageOut",
            ("/v1/activities/{activity_id}/save", "put"): "ActivitySaveOut", ("/v1/activities/{activity_id}/save", "delete"): "ActivitySaveOut",
            # 소윤
            ("/v1/activities/search", "get"): "ActivitySearch",
            ("/v1/pii-check", "post"): "PiiCheck",
            ("/v1/publish/preview", "post"): "PublishPreview", ("/v1/publish/confirm", "post"): "PublishConfirm",
            ("/v1/publish/unpublish", "post"): "Unpublish", ("/v1/publish/settings", "post"): "PublishSettings",
            ("/v1/publish/status/{experience_id}", "get"): "PublishStatus",
            ("/v1/qa", "post"): "CardQa", ("/v1/qa/{qa_id}", "patch"): "CardQa", ("/v1/qa/{qa_id}", "delete"): "QaDeleted",
            ("/v1/qa/{qa_id}/answer", "post"): "CardQa", ("/v1/qa/{qa_id}/answer", "delete"): "CardQa",
            ("/v1/qa/{qa_id}/curious", "post"): "QaCurious", ("/v1/qa/{qa_id}/curious", "delete"): "QaCurious",
            ("/v1/qa/{qa_id}/helpful", "post"): "QaHelpful",
            ("/v1/reports", "post"): "ReportOut", ("/v1/reports/{report_id}", "get"): "DeletedReport"}
    for (p, m), name in want.items():
        rs = paths[p][m]["responses"]
        refs = [v["content"]["application/json"]["schema"].get("$ref", "") for c, v in rs.items()
                if c.startswith("2") and "content" in v]
        assert any(r.endswith("/" + name) for r in refs), (p, m, refs)
