# 상시 배포용 (이슈 #43). 임베딩은 바깥 API 로 부르므로(EMBED_BACKEND=openai) 모델 파일이 들어가지 않는다. 512MB 서버 기준
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /srv
COPY pyproject.toml ./
COPY app ./app
RUN pip install .
# 비밀값은 이미지에 넣지 않는다. 배포 서비스의 환경변수로 넣는다 (.env 는 .dockerignore 로 뺌)
RUN useradd --system --no-create-home genz
USER genz
EXPOSE 8080
# 프로세스는 하나만. 둘 이상이면 알림·질문 주기 작업이 그만큼 겹쳐 돈다
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
