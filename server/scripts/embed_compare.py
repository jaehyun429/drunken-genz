"""임베딩을 API 로 옮겨도 되는지 확인 (이슈 #43). 같은 글을 지금 방식(이 프로세스 안의 BGE-M3)과 API 로 각각 벡터로 바꿔 견준다.

   보는 것 두 가지
   1. 같은 글의 두 벡터가 얼마나 같은가 (코사인). 같은 모델이면 0.99 이상이 나와야 한다
   2. 질문으로 카드를 찾았을 때 순서가 같은가 (위 5장이 몇 장 겹치는지, 유사도가 얼마나 달라지는지).
      유사도가 달라지면 관련 경험 기준값(RELATED_MIN_SIMILARITY)을 다시 맞춰야 한다

   글은 지어낸 것만 쓴다 (seed_public_cards.json 의 카드 20장, fake_experiences.json 에서 만든 검색 글). DB 는 안 건드린다.

   cd server
   EMBED_COMPARE_BASE_URL=<API 주소> EMBED_COMPARE_MODEL=<모델 이름> EMBED_COMPARE_API_KEY=<키> \
     .venv/bin/python -m scripts.embed_compare

   예: DeepInfra      https://api.deepinfra.com/v1/openai                              BAAI/bge-m3
       Cloudflare     https://api.cloudflare.com/client/v4/accounts/<계정 id>/ai/v1     @cf/baai/bge-m3
   키는 터미널에만 넣고 파일이나 채팅에 적지 않는다."""
import asyncio, json, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from app.config import settings
from app.constants import RELATED_MIN_SIMILARITY
from app.embedding import client
from app.embedding.text import card_text

HERE = pathlib.Path(__file__).resolve().parent
TOP = 5


def _cards() -> list[str]:
    rows = json.loads((HERE / "seed_public_cards.json").read_text(encoding="utf-8"))
    rows = rows["cards"] if isinstance(rows, dict) else rows
    return [card_text(r) for r in rows]


def _queries() -> list[str]:
    """관련 경험이 쓰는 검색 글과 같은 꼴: 출처 경험 맥락 + 질문 (CLAUDE.local.md 5장)."""
    rows = json.loads((HERE / "fake_experiences.json").read_text(encoding="utf-8"))
    rows = rows["experiences"] if isinstance(rows, dict) else rows
    out = []
    for r in rows:
        did = ", ".join(r.get("did_chips") or [])
        out.append(f"{r.get('activity_name', '')} {r.get('genre', '')} {r.get('role', '')} {did}\n"
                   f"다음엔 다른 방식으로 해보면 어떨까요?")
    return out


def _dot(a, b) -> float:
    return sum(x * y for x, y in zip(a, b))


async def _embed(backend: str, texts: list[str]) -> list[list[float]]:
    s = settings()
    if backend == "api":
        s.embed_backend = "openai"
        s.embed_base_url = os.environ["EMBED_COMPARE_BASE_URL"]
        s.embed_model = os.environ["EMBED_COMPARE_MODEL"]
        s.embed_api_key = os.environ["EMBED_COMPARE_API_KEY"]
        client._openai = None
    else:
        s.embed_backend = "local"
        s.embed_model = "BAAI/bge-m3"
    out = []
    for i in range(0, len(texts), 16):
        out += await client.embed(texts[i:i + 16])
    return out


def _rank(q, cards) -> list[tuple[int, float]]:
    return sorted(((i, _dot(q, c)) for i, c in enumerate(cards)), key=lambda x: -x[1])


async def main():
    for k in ("EMBED_COMPARE_BASE_URL", "EMBED_COMPARE_MODEL", "EMBED_COMPARE_API_KEY"):
        if not os.environ.get(k):
            sys.exit(f"{k} 가 없습니다. 파일 맨 위 쓰는 법을 보세요")
    cards, queries = _cards(), _queries()
    texts = cards + queries
    print(f"글 {len(texts)}개 (카드 {len(cards)}, 검색 글 {len(queries)}) 를 두 방식으로 벡터로 바꿉니다")
    local = await _embed("local", texts)
    api = await _embed("api", texts)

    same = sorted(_dot(a, b) for a, b in zip(local, api))
    print(f"\n1. 같은 글의 두 벡터 (코사인)  최소 {same[0]:.4f}  중간 {same[len(same) // 2]:.4f}  최대 {same[-1]:.4f}")
    print("   0.99 이상이면 같은 모델로 봐도 됩니다. 그보다 낮으면 공개 카드 벡터를 전부 다시 만들어야 합니다")

    lc, ac = local[:len(cards)], api[:len(cards)]
    overlap, drift, flips = [], [], 0
    for lq, aq in zip(local[len(cards):], api[len(cards):]):
        lr, ar = _rank(lq, lc), _rank(aq, ac)
        overlap.append(len({i for i, _ in lr[:TOP]} & {i for i, _ in ar[:TOP]}))
        ls, as_ = dict(lr), dict(ar)
        drift += [abs(ls[i] - as_[i]) for i in ls]
        flips += sum((ls[i] >= RELATED_MIN_SIMILARITY) != (as_[i] >= RELATED_MIN_SIMILARITY) for i in ls)
    print(f"\n2. 검색 글 {len(queries)}개로 카드 {len(cards)}장을 찾았을 때")
    print(f"   위 {TOP}장이 겹치는 수  평균 {sum(overlap) / len(overlap):.1f}  최소 {min(overlap)}")
    print(f"   유사도 차이  평균 {sum(drift) / len(drift):.4f}  최대 {max(drift):.4f}")
    print(f"   기준값 {RELATED_MIN_SIMILARITY} 을 사이에 두고 갈린 쌍  {flips} / {len(drift)}")


if __name__ == "__main__":
    asyncio.run(main())
