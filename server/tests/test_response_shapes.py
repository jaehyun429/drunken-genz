"""app/responses.py 가 라우터에 붙어서 앱 타입에 나오는지."""
from app.main import app


def test_my_endpoints_declare_response_models():
    paths = app.openapi()["paths"]
    want = {("/v1/cards", "get"): "CardList", ("/v1/cards/{experience_id}", "get"): "CardDetail",
            ("/v1/reactions", "post"): "ReactionOut", ("/v1/related", "post"): "RelatedOut",
            ("/v1/analysis", "post"): "AnalysisOut", ("/v1/analysis/feedback", "post"): "FeedbackOut",
            ("/v1/questions/{question_id}/answer", "post"): "AnswerOut",
            ("/v1/questions/regenerate", "post"): "BatchStarted", ("/v1/questions/retry", "post"): "BatchStarted",
            ("/v1/search", "get"): "SearchOut"}
    for (p, m), name in want.items():
        rs = paths[p][m]["responses"]
        refs = [v["content"]["application/json"]["schema"].get("$ref", "") for c, v in rs.items()
                if c.startswith("2") and "content" in v]
        assert any(r.endswith("/" + name) for r in refs), (p, m, refs)
