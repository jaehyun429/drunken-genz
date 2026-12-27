"""환경변수. 코드에 주소·키·모델명을 박지 않는다 (CLAUDE.md 2장)."""
from functools import lru_cache
from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql://postgres:postgres@localhost:54329/genz"
    supabase_url: str = ""            # https://<프로젝트>.supabase.co  앱 토큰(ES256)을 공개키로 검증할 때 쓴다. 비밀값 아님
    supabase_jwt_secret: str = ""     # HS256 토큰을 받을 때만. 비워 두면 HS256 토큰은 거절
    auth_dev_bypass: bool = False
    webhook_secret: str = "change-me"
    # 질문 sweep 켜기. false 면 웹훅을 놓친 경험에 질문을 만들지 않는다 (임베딩 sweep 은 그대로). 팀 DB 를 보는 서버가 둘 이상일 때 하나만 켠다
    question_sweep: bool = True
    cors_origins: str = ""            # 쉼표로 여러 개. 앱을 웹으로 볼 때만 (예: http://localhost:8081)

    # LLM — Claude API (12/19 GPU 서버 사용 금지로 vLLM 에서 옮김). 키는 배포 비밀값으로만
    llm_model: str = "claude-sonnet-5-5"
    # 키 이름은 LLM_API_KEY 또는 ANTHROPIC_API_KEY. 둘 다 .env 에서도 읽는다 (SDK 는 .env 를 안 읽고 프로세스 환경변수만 봄)
    llm_api_key: str = Field("", validation_alias=AliasChoices("LLM_API_KEY", "ANTHROPIC_API_KEY"))
    llm_timeout_s: float = 60.0       # 질문 생성 평균 6.7초, 가장 긴 것 16초 (12/19 Sonnet 5.5 medium 실측)
    llm_effort: str = "medium"        # 생각하는 양 low | medium | high. 비우면 모델 기본값(high)
                                      # 12/19 실측 (기록 7개): high 20.6초 · medium 6.7초 · low 5.1초, 질문 문장은 거의 같았다 (내 판단)

    # 임베딩 — BGE-M3 고정 (CLAUDE.md 2장). openai = vLLM /v1/embeddings, local = 이 프로세스 안에서 sentence-transformers
    embed_backend: str = "openai"
    embed_base_url: str = "http://localhost:18001/v1"
    embed_model: str = "BAAI/bge-m3"
    embed_api_key: str = "x"
    embed_timeout_s: float = 30.0

    # 푸시 — Expo Push. 토큰은 Expo 프로젝트에서 "push security"를 켰을 때만 필요
    expo_push_url: str = "https://exp.host/--/api/v2/push/send"
    expo_access_token: str = ""


@lru_cache
def settings() -> Settings:
    return Settings()
