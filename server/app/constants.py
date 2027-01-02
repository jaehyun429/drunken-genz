"""글자 수·개수 제한·임계값은 전부 여기 (CLAUDE.md 12장). 화면·함수마다 숫자를 박지 않는다."""

# 인증 (app/auth.py). 명세에 없는 값이라 재현이 정함 (11/16)
AUTH_JWT_AUDIENCE = "authenticated"   # Supabase 로그인 사용자 토큰의 aud. anon·service_role 키는 aud 가 없어 걸러진다
AUTH_JWKS_ALGS = ("ES256", "RS256")   # 공개키로 검증하는 방식. Supabase 가 낼 수 있는 비대칭 두 가지
AUTH_JWKS_TTL_S = 600                 # 공개키를 담아 두는 시간. Supabase 쪽 캐시도 10분
AUTH_JWKS_REFETCH_MIN_S = 30          # 모르는 kid 가 와도 이 간격보다 자주 다시 받지 않는다
AUTH_JWKS_TIMEOUT_S = 5.0
AUTH_JWT_LEEWAY_S = 30                # 서버 시계가 조금 달라도 방금 받은 토큰을 거절하지 않게

# 질문 생성 (11/14 기획 변경: PRD 7.2·7.2.1, 기능명세서 14장. API 명세 v0.3.2)
QUESTION_COUNT = 4               # 경험 하나당 4개 고정. 더 적어보기 0~2 + 나머지는 해볼 것·상상해보기 (각 1개 이상)
                                 # TODO(기획): 모델이 4개를 못 채우면 있는 만큼만 저장한다
QUESTION_WRITE_MORE_MAX = 2      # 더 적어보기 최대. 빈 칸 우선순위는 schemas.AXES_WRITE_MORE 순서
QUESTION_CANDIDATE_MAX = 10      # 모델이 낸 후보 가운데 걸러낸 뒤 들고 있는 수. 여기서 4개를 고른다 (generate.compose)
QUESTION_TEXT_MAX = 60           # 한 문장 길이 상한. 넘으면 버림. PRD 7.2 (1/1 개정: 60자 이내, 50자 안팎 권장. 그 전에는 40)
QUESTION_ANSWER_MAX = 80         # 더 적어보기 답 한 줄 (기능명세서 14.1). db/003 의 check 와 같은 값
QUESTION_DONE_ANSWER_MAX = 80    # '이미 해봤어요' 답 (question.done_answer, 앱이 직접 씀). TODO(기획): 길이. db/011 의 check 와 같은 값
QUESTION_REGEN_PER_WINDOW = 1    # 사용자 재생성: 기록당 24시간에 1번
QUESTION_REGEN_WINDOW_H = 24     #   + 그 24시간 안에 더 적어보기에 답한 수만큼 더.
                                 # TODO(기획): 답으로 생긴 1번이 언제까지 유효한지, 새 질문이 없던 시도도 세는지 미정 (지금은 24시간, 센다)
QUESTION_SAVE_MAX = 20           # 담기 최대
# 상황 칩 가운데 '내가 내린 결정'(PRD 6.6, 6개). 이 칩은 상상해보기가 아니라 해볼 것(axis=decision)의 재료다.
# 띄어쓰기를 뺀 글자가 같을 때만 맞는 것으로 본다. 직접 입력한 상황 칩은 전부 '고를 수 없음'.
# TODO(기획): 앱이 쓰는 칩 표가 레포에 없어 PRD 글자 그대로 넣었다. 칩 표가 나오면 거기서 읽는다
QUESTION_DECISION_CHIPS = ("범위 축소", "피드백 반영", "새 형식 시도", "재실험", "원인 추적", "수업 방식 변경")
# 분야별 '주로 한 일' 칩 (기록 4단계). 앱 mobile/src/constants/choices.ts (지은님 프로토타입 12/27) 와 같은 글자. 거기가 바뀌면 여기도.
# 질문 생성이 '같은 분야에서 아직 고르지 않은 한 일'을 해볼 것 재료로 쓴다 (PRD 7.2 재료 2). 기타는 공통만
DID_CHIPS_COMMON = ("기획하기", "일정 조율", "문제 해결", "기록·정리", "설명·안내", "발표하기")
DID_CHIPS_BY_GENRE = {
    "행사 운영": ("현장 운영", "인원 배치", "연락·섭외", "예산·물품 관리", "시상·진행"),
    "개발·IT": ("기능 구현", "설계", "배포", "디버깅", "AI 도구 활용"),
    "디자인·콘텐츠": ("시각물 제작", "콘텐츠 기획", "촬영·편집", "작업물 수합"),
    "음악·공연": ("연주", "보컬", "작곡·편곡", "합주", "무대 준비"),
    "연구·실험": ("실험 설계", "데이터 분석", "문헌 조사", "결과 정리"),
    "교육·멘토링": ("수업 진행", "개별 지도", "교안 준비", "질문 응대"),
    "경영·마케팅": ("시장 조사", "기업 컨택", "전략 기획", "데이터 정리"),
    "서비스·응대": ("고객 응대", "안내", "반복 업무", "운영 보조"),
}
LLM_MAX_ATTEMPTS = 3             # 서버 자동 재시도. 재생성 횟수에 안 셈
LLM_MAX_TOKENS = 16000            # 응답 상한. Claude 는 생각(thinking) 토큰까지 세서 4096 이면 잘릴 수 있다. 쓴 만큼만 냄
LLM_FALLBACK_BETA = "server-side-fallback-2026-07-01"   # 거절 시 서버가 대체 모델로 (fallbacks="default")
LLM_RETRY_BACKOFF_S = (1.0, 2.0) # 1차 실패 후 1초, 2차 실패 후 2초
QUESTION_DEDUPE_SIMILARITY = 0.5 # 문자 2-gram 자카드. 이상이면 겹치는 질문으로 보고 뒤의 것을 버림. 이전에 보여준 질문과 견줄 때도 같은 값
QUESTION_REASK_MAX = 1           # 걸러낸 뒤 4개가 안 되거나 해볼 것·상상해보기 중 하나가 없으면 다시 묻는 횟수. 재생성 횟수에 안 셈
QUESTION_REASK_PROMPT = "question_reask_v3"   # 다시 물을 때 사용자 메시지 뒤에 붙이는 글
QUESTION_SOURCE_SNAP_SIMILARITY = 0.6  # 출처가 기록에 없는 글자면(오타 등) 이 이상 닮은 칩·문장으로 바꾼다. 문자 2-gram 자카드
QUESTION_PROMPT = "question_v9"  # app/llm/prompts/<이름>.md. v9 (1/2) = v8 에서 정해진 문장 틀을 빼고 열린 질문으로, 60자 (PRD 7.2 1/1 개정). 되돌리려면 "question_v8", QUESTION_REASK_PROMPT "question_reask_v2", QUESTION_TEXT_MAX 40, QUESTION_CLOSED_ENDINGS ()
# 질문 끝맺음. 프롬프트의 문장 틀과 짝이다. PRD 7.2 문장 틀이 전부 "요?"로 끝난다 (v3 로 되돌리면 r"\?$").
# 문장 틀 자체("다음엔 ~해보면 어떨까요?")는 프롬프트로만 맞춘다. 필터는 끝맺음만 본다
QUESTION_ENDING = r"요\?$"
# 끝맺음으로 버리는 꼴 (PRD 7.2 문장 쓰는 법, 1/1). 해볼 것: 할 일을 정해서 권하는 꼴. 상상해보기: "~다면 어땠을까요?"로만 끝남
QUESTION_CLOSED_ENDINGS = {"try_next": r"(볼까요|보면 어떨까요|건 어떨까요|것은 어떨까요|는 게 어떨까요)\?$",
                           "imagine": r"(다면|라면|더라면|으면),? ?(과연 )?(어땠을까요|어떨까요)\?$"}

# 주기 점검 (DB 웹훅은 실패해도 재전송이 없어서 서버가 빈 곳을 채움)
SWEEP_INTERVAL_S = 300           # 5분마다
SWEEP_MIN_AGE_S = 60             # 저장 직후 웹훅이 오는 중일 수 있으니 1분은 기다림
SWEEP_BATCH_LIMIT = 20           # 한 번에 최대 몇 개
SWEEP_MAX_AGE_H = 72             # 이보다 오래된 경험은 질문을 안 만든다. 서버를 처음 켜거나 오래 껐다 켤 때 쌓인 기록 전부에 LLM 을 부르지 않게 (12/27 하영님 지적)

# 임베딩 (공개된 경험만. 모델 BGE-M3 1024차원 코사인 — 바꾸면 전부 다시 돌려야 해서 안 바꿈)
EMBED_DIM = 1024
EMBED_TEXT_MAX_CHARS = 2000      # 한 문단 상한. BGE-M3 는 8192 토큰까지 받지만 카드는 이보다 훨씬 짧다
EMBED_SWEEP_MIN_AGE_S = 60       # 공개 직후 웹훅이 오는 중일 수 있으니 1분은 기다림
EMBED_SWEEP_BATCH_LIMIT = 50

# 관련 경험
RELATED_MAX = 10                 # POST /related 한 번에 주는 기본 개수 (limit 을 안 보냈을 때). EXP-01 화면의 첫 목록
RELATED_LIST_MAX = 30            # 질문 하나의 관련 경험 전체 상한 = LLM 이 고를 수 있는 최대 개수 (EXP-01d 더보기, 12/10 명세)
                                 # 결정: 명세엔 "스크롤로 더 불러옴"만 있고 끝 개수가 없음. 후보 수(RELATED_CANDIDATES)와 같게
RELATED_PAGE_MAX = 30            # limit 상한
RELATED_CANDIDATES = 30
RELATED_MIN_SIMILARITY = 0.55    # BGE-M3 코사인. 11/14 유튜브 추출본 481장 실측: 질문만 넣으면 전체 중앙값 0.36~0.41, 상위 0.5~0.58 로
                                 # 0.35 는 아무것도 못 거름. 질문을 "출처 경험 맥락 + 질문" 으로 넣으면 맞는 카드 0.64~0.70, 중앙값 0.41~0.47
                                 # → 0.55. 팀 카드 20장 들어오면 다시 본다 (scripts/embed_eval.py)
RELATED_QUERY_WITH_CONTEXT = True # 관련 경험 검색어 = 출처 경험(활동/장르/역할/한 일) + 질문. 질문만 넣는 것보다 top1 이 +0.1~0.17
RELATED_FILTER_CANDIDATES = 100  # filter 가 all 이 아니면 걸러낸 뒤에도 30개가 남게 넉넉히 뽑는다
RELATED_REASON_MAX = 60          # "왜 관련 있는지" 한 줄 상한. 넘으면 reason 만 null (카드는 남김). 결정: 명세에 길이 없음
RELATED_LLM_ATTEMPTS = 2         # /related 는 앱이 기다리는 호출이라 질문 생성(3회)보다 덜 재시도. 실패하면 유사도 순으로 내려주고 캐시 안 함
RELATED_NOTIFY_RECHECK_LIMIT = 200  # 새 공개 카드 하나당 맞춰볼 notify_on_related 질문 수 상한
RELATED_EMPTY_TTL_H = 1          # 재정렬(LLM)이 후보를 다 빼서 0개가 된 결과를 믿는 시간. 지나면 다음에 열 때 다시 계산
                                 # 결정: 명세에 없음 (12/27 하영님 제안 값). 후보가 아예 없어서 0개인 결과는 저장하지 않는다 (LLM 을 안 불러 다시 계산이 싸다)

# 탐색·카드·반응 (API 명세 2부 탐색·카드)
CARDS_PAGE_SIZE = 20             # GET /cards 한 번에. 명세
CARDS_GENRE_MAX = 20             # genre 쿼리 길이 상한 (분야 이름보다 넉넉히). 목록 밖의 값은 빈 결과
# 반응 칩 (EXP-02-⑥). 앞의 둘이 지은님 프로토타입(12/10), 뒤의 셋은 예전 것 (이미 쌓인 행·아직 안 바꾼 앱 때문에 받는다).
# TODO(기획): 예전 셋을 없앨지. db/011 의 check 와 같아야 함
# 상황이 필수가 되면서(01/02 기획 회의) 생긴 "없음" 칩. 앱 mobile/src/constants/choices.ts 의 NO_SITUATION_CHIP 과 같은 글자.
# 상황이 아니라 "상황 없음" 표시라 질문, 분석, 임베딩, 검색의 재료로 쓰지 않는다
NO_SITUATION_CHIP = "특별한 일 없었어요"


def real_situations(chips) -> list[str]:
    """상황 칩에서 "특별한 일 없었어요"를 뺀 것."""
    return [c for c in (chips or []) if isinstance(c, str) and c.strip() != NO_SITUATION_CHIP]


REACTION_CHIPS = ("도움이 됐어요", "관련성이 부족해요")   # 12/28 확정. 예전 셋은 새로 안 받고, 남긴 행은 그대로 둔다 (DB 제약은 다섯)
REACTION_HELPFUL = "도움이 됐어요"   # 작성자에게 개수로 보이는 긍정 반응
REACH_FREQUENT_MIN = 3           # 닿은 곳의 '자주 언급된 점'은 이유가 이만큼 쌓였을 때만 (앱 요청 S-12). TODO(기획)
REACH_FREQUENT_MAX = 3           # 많이 나온 이유 칩 몇 개까지. TODO(기획)
REACTION_NOTE_MAX = 80           # '어떤 점이 달랐나요?'(선택). TODO(기획): 길이가 명세에 없어 보강글과 같게 둠

# 찾아보기 검색 (기능명세서 19장 POL-29, EXP-03a). 지은 12/17: 친 글자 그대로 찾고, 뜻이 비슷한 것은 MVP 에서 뺌
SEARCH_QUERY_MIN_CHARS = 2       # 띄어쓰기 빼고 센다. 공식 활동 검색과 같게
SEARCH_QUERY_MAX_CHARS = 40      # 결정: 명세에 없음. 활동명 상한(40자)과 같게
SEARCH_PREVIEW_PER_GROUP = 3     # 전체 보기에서 묶음마다 (명세 "묶음별 2~3개 + 더보기")
# 활동 페이지·활동 담기 (19장 ACT-01, POL-28). TODO(기획): 둘 다 12/28 임시값
ACTIVITY_PREVIEW = 2             # 활동 페이지 첫 화면의 후기·Q&A 개수 (ACT-01 '후기 2개 + 더보기, Q&A 2개')
ACTIVITY_SIMILAR_MAX = 5         # 경험이 적은 활동에서 보여 줄 같은 분야 활동 수 (ACT-01a-③). 개수는 명세에 없음 TODO(기획)
ACTIVITY_GENRE_LIST_MAX = 50     # 분야로 둘러보기 한 번에 (EXP-03-⑥). 공식 활동이 수십 개라 페이지 없이
SEARCH_SUGGEST_MAX = 3           # 검색 결과가 없을 때 '혹시 이 활동인가요?' (EXP-03b-②: 최대 3개)
SEARCH_SUGGEST_SIMILARITY = 0.3  # 글자 닮음(pg_trgm) 하한. 한 글자 틀린 이름이 0.5 쯤. 명세에 없음 TODO(기획)
SEARCH_PAGE_SIZE = 20            # 한 묶음만 볼 때 한 번에 (GET /cards 와 같게)
SEARCH_EXPERIENCE_COUNT_MIN = 5  # 공식 활동 행의 경험 수가 이보다 적으면 null → 앱이 '경험이 아직 적어요' (EXP-03a-②, BLUR_MIN_RECORDS 와 같은 숫자)
# 내용 일치 순서: 걸린 칸 가운데 가장 무거운 칸 → 앞부분 일치 → 걸린 칸 수 → 최신 공개. 결정: 명세는 "관련도 순"뿐
SEARCH_FIELD_WEIGHTS = {
    "activity_name": 3, "role": 3, "did_chips": 3, "custom_chips": 3,
    "situation_chips": 2, "one_liner": 2, "did_notes": 2, "situation_notes": 2,
    "genre": 1,
}

# 공식 활동 검색 (소윤)
ACTIVITY_SEARCH_MIN_CHARS = 2    # 띄어쓰기 빼고 센다
ACTIVITY_SEARCH_LIMIT = 5
ACTIVITY_RECORD_COUNT_MIN = 5    # 기록 수가 이보다 적으면 null (명세 1.8)
ACTIVITY_ORGS_ENABLED = False    # 12/7 회의: 운영기관 뺌 → 검색 has_orgs 항상 false. 목록(official_activity_org)은 지우지 않고 보관

# 프로필 (소윤). db/000_soyun_record.sql profile 의 check 와 같아야 함
PROFILE_NICKNAME_MIN = 2         # 피그마 PRF-⑨
PROFILE_NICKNAME_MAX = 12
PROFILE_BIO_MAX = 100            # 공개용 한 문장. TODO(기획): 길이 (기록 한 줄과 같게 둠)
PROFILE_SCHOOL_MAX = 40
PROFILE_MAJOR_MAX = 40
PROFILE_GRADE_MAX = 10

# 공개 스냅샷 (소윤). 모양을 바꾸면 올림 — 읽는 쪽(cards/public.py, embedding/text.py)이 옛 모양을 구분할 수 있게
SNAPSHOT_VERSION = 2             # 11/29: official_activity.id, official_org, role_broad 추가. 공식 활동 고른 기록은 activity_name = 공식 이름

# 흐리기 (소윤, 11/29 지은 "익명 경험 공개 방식"). 공개 기록이 이보다 적으면 학교명 숨김·기간 숨김·직책 넓히기
# 12/1 결정: 5개 미만이면 흐림 (지은 표의 "이하"·예시의 "미만" 중 미만. 공식 활동 record_count 와 같은 숫자)
BLUR_MIN_RECORDS = 5

# 분석 (CLAUDE.local.md 6장). 아래에서 ANALYSIS_MIN_RECORDS·PATTERN_MIN_EVIDENCE 말고는 명세에 없어 11/15 구현하면서 정한 값
ANALYSIS_MIN_RECORDS = 3         # 미만이면 잠김. 회차 기록도 셈
PATTERN_MIN_EVIDENCE = 2         # 패턴 하나의 근거 기록 수 하한. 회차 기록도 기록 하나로 센다
ANALYSIS_PROMPT = "analysis_v3"  # app/llm/prompts/<이름>.md. v2 (11/22): 남긴·숨긴 문장의 근거를 다시 센다 (15장). v3 (11/28): 직접 쓴 글부터 찾고 근거 대목(quotes)을 먼저 옮겨 적는다
ANALYSIS_PATTERN_MAX = 5         # 내려주는 패턴 수 상한. 근거 수 많은 순 (기능명세서 15장: 처음 3개, 더보기로 5개. 3개에서 자르는 것은 앱)
ANALYSIS_RESURFACE_MIN_RECORDS = 5   # "아니에요" 패턴을 다시 보여줄 수 있는 전체 기록 수 (15장 "기록 5개(처음 3 + 추가 2) 이후").
                                     # TODO(기획): 전체 기록 수로 읽었다. "아니에요" 뒤로 2개 더인지 확인
ANALYSIS_RESURFACE_NEW_EVIDENCE = 1  # "아니에요" 뒤에 쓴 기록 가운데 같은 내용이 적힌 기록이 이만큼 있어야 다시 보여준다 (한 번만).
                                     # TODO(기획): 15장은 "새 기록에서 같은 선택이 더 반복됐을 때"라고만 한다
ANALYSIS_TEXT_MAX = 80           # 패턴 한 문장 길이 상한. 넘으면 버림
ANALYSIS_EDIT_MAX = 60           # "수정할게요"로 고친 문장 길이 상한 (기능명세서 ANA-01b-①: 최대 60자)
# 패턴 끝맺음. 프롬프트의 말투와 짝이라 같이 바꾼다. 질문(v4)과 같이 존댓말, 평서문 "~요."
# TODO(기획): 말투는 PRD 7장 톤 규칙이 정한다
ANALYSIS_ENDING = r"요\.$"
ANALYSIS_DEDUPE_SIMILARITY = 0.5 # 틀 낱말을 뺀 문자 2-gram 자카드 (analysis/filters.alike). 이상이면 이미 있는 패턴과 겹친다고 보고 버림
ANALYSIS_BLOCK_SIMILARITY = 0.5  # "아니에요"를 받은 패턴과 이 이상 닮으면 다시 내지 않는다. 낱말이 거의 같은 것만 잡힌다.
                                 # 바꿔 말한 것은 프롬프트의 "만들지 않을 문장"에 맡긴다. TODO(기획): "비슷한 내용"의 범위
ANALYSIS_INPUT_MAX_RECORDS = 60  # LLM 에 넣는 기록 수 상한. 넘으면 최근 것부터. record_count 는 전체를 센다
ANALYSIS_AVOID_PROMPT_MAX = 20   # 프롬프트의 "만들지 않을 문장"에 넣는 개수 상한 (최근 것부터). 필터는 전부와 견준다
# 선택 기준 문장 (ANA-01-④, 15장). TODO(기획): 아래 넷 다 12/28 임시값
ANALYSIS_CRITERIA_PROMPT = "criteria_v1"
ANALYSIS_CRITERIA_MAX = 60       # 한 문장 길이. 고친 문장 상한(ANALYSIS_EDIT_MAX)과 같게
ANALYSIS_CRITERIA_MIN_PATTERNS = 2   # 보이는 패턴이 이만큼 있어야 만든다. 하나로는 '기준'이라 하기 어렵다
ANALYSIS_CRITERIA_RETRY_PER_DAY = 3  # '아니에요 → 새 문장' 하루 횟수 (15장). 날은 한국 시간
ANALYSIS_LLM_ATTEMPTS = 2        # /analysis 는 앱이 기다리는 호출이라 질문 생성(3회)보다 덜 재시도. 실패하면 AI_UNAVAILABLE

# 알림
NOTIFICATION_KEEP_DAYS = 30
TZ = "Asia/Seoul"
# 푸시 (이슈 #18). 아래는 명세에 없어 11/22 구현하면서 정한 값
NOTIFY_TICK_S = 60                # 밀린 푸시를 보는 주기. 정해진 시각 푸시(오전 9시, 저녁 6시)도 이 주기 안에 나간다
NOTIFY_PURGE_EVERY_TICKS = 60     # 오래된 알림 삭제는 한 시간에 한 번
PUSH_BATCH = 500                  # 한 번에 보는 알림 수
PUSH_MAX_AGE_H = 24               # 이보다 오래 밀린 알림은 푸시하지 않는다 (서버가 오래 꺼져 있었을 때 한꺼번에 쏟아지지 않게)
PUSH_CHUNK = 100                  # Expo 가 한 요청에 받는 메시지 수 상한
PUSH_TIMEOUT_S = 10.0
RELATED_NOTIFY_HOUR = 9            # 새 관련 경험 알림을 만드는 시각 (한국 시간). 9시대에 한 번, 서버가 그 시간 내내 꺼져 있었으면 다음 날 (지은 11/14)
# 11/24 회의·기능명세서 16장: 방해 금지 시간은 없앴다. 켜고 끄는 단위는 종류(type)가 아니라 아래 6가지 분류다.
# notification_setting.types 의 키는 분류 이름. 없는 키는 켬. 예전처럼 종류 이름으로 꺼 둔 값도 계속 받는다
NOTIFICATION_CATEGORIES = {
    "qa": ("new_question", "answer"),            # 질문/답변
    "recommend": ("related_found", "activity_new"),   # 추천 경험. activity_new = 담아 둔 활동에 새 경험 (ACT-01a, db/012)
    "reach": ("helpful", "saved"),                # 내 경험이 닿은 곳
    "reminder": ("reminder",),                    # 진행 중 활동 리마인드
    "draft": ("draft",),                          # 미뤄둔 경험 (앱 로컬 알림일 수 있다. 저장 위치 미정)
    "verification": ("verification",),            # 증빙 (알림은 아직 안 만든다)
    # ⑦ 신고·이용 제한 (12/22, 소윤 12/27). 푸시만 끌 수 있고 알림함에는 늘 남는다 — type_on 은 푸시에만 쓰여서 그대로 된다.
    # 안드로이드 채널 이름도 이것 (PUSH_ANDROID_CHANNELS) → 앱이 'moderation' 채널을 만들어야 함
    "moderation": ("report_received", "report_deleted", "content_deleted", "report_restored", "write_restricted",
                   "restriction_lifted"),
}
PUSH_FIXED_HOUR = {"helpful": 18, "saved": 18}   # 생긴 즉시가 아니라 그 뒤 처음 오는 이 시각(한국 시간)에 푸시. 내 경험이 닿은 곳 = 저녁 6시 (11/24)
PUSH_ANDROID_CHANNELS = True       # 12/22 켬: 하영님 앱(#38)이 분류 이름 그대로 채널 6개를 만듦. True 면 푸시에 channelId(분류 이름)를 싣는다. 앱이 그 채널을 만들기 전에 켜면 안드로이드에서 알림이 안 뜬다 (Expo 문서)
REMINDER_WEEK_START = 0            # 리마인드의 "그 주" 가 시작하는 요일. 0=월 … 6=일 (date.weekday). 명세에 없어 월요일로 잡음 TODO(기획)
REMINDER_LATE_MAX_MIN = 60         # 리마인드 시각을 이만큼 넘기면 그날 것은 건너뛴다 (서버가 꺼져 있다 켜졌을 때 한참 늦은 리마인드를 보내지 않게)

# ---------- 카드 Q&A (소윤, 기능명세서 12/22 POL-12·QA-01~04) ----------
QA_QUESTION_MIN = 10              # 질문 10~500자 (12/10). db/008 의 check 와 같은 값
QA_QUESTION_MAX = 500
QA_ANSWER_MIN = 1                 # 답변 1~500자 (QA-04a-②)
QA_ANSWER_MAX = 500
QA_DAILY_MAX = 5                  # 사용자당 하루(한국 시간) 질문 수. [제안] 한도 (POL-12)
QA_PER_CARD_MAX = 3               # 사용자당 카드 하나에 남길 수 있는 질문 수. [제안] 한도
# 질문자 익명 닉네임 "형용사 동물" (QA-01-①, 피그마 "부지런한 펭귄"). asker_id 해시로 골라서 사람마다 고정, 저장하지 않음.
# 앱은 동물로 기본 이미지를 고른다. 목록 순서를 바꾸면 모든 닉네임이 바뀐다 — 뒤에 더하기만 할 것
QA_NICK_ADJECTIVES = ("부지런한", "조용한", "느긋한", "다정한", "씩씩한", "궁금한", "차분한", "명랑한", "꼼꼼한", "용감한",
                      "수줍은", "성실한", "엉뚱한", "따뜻한", "재빠른", "신중한", "유쾌한", "든든한", "말랑한", "반짝이는")
QA_NICK_ANIMALS = ("펭귄", "고래", "수달", "다람쥐", "고양이", "강아지", "토끼", "부엉이", "판다", "여우",
                   "거북이", "햄스터", "돌고래", "코알라", "사슴", "오리", "참새", "알파카", "두더지", "해달")
# 도움이 된 이유 (POL-14·QA-03, 12/10 라디오 5개). 글자 그대로 저장 — db/009 의 check 와 같아야 함
HELPFUL_CHIPS = ("비슷한 상황에서 어떻게 판단할지 알게 됐어요", "바로 해볼 수 있는 방법을 얻었어요",
                 "몰랐던 사정(인원·기간·비용 등)을 알게 됐어요", "내 경험과 비교해볼 수 있었어요", "기타")
HELPFUL_OTHER = "기타"            # 이것만 글 필수 (QA-03-②)
HELPFUL_TEXT_MAX = 80
# 신고 (POL-16·QA-05-①). 글자 그대로 저장 — db/010 의 check 와 같아야 함
REPORT_REASONS = ("부적절하거나 불쾌한 내용", "연락처·개인정보 요구", "홍보·광고", "기타")
REPORT_OTHER = "기타"             # 이것만 글 필수
REPORT_NOTE_MAX = 80
# 인정된 신고 3회면 7일 글쓰기 제한 — 숫자는 db/010 admin_delete_report 에 있음 (운영자 함수가 정함)
