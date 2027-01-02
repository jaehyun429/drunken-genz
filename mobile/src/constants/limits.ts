// 글자 수·개수·기간 제한은 이 파일 한 곳에 (CLAUDE.md 14장). 화면에 숫자를 박지 않는다

// 임시 저장(폰에만) 보관 기간 (CLAUDE.md 6장, 11/09 확정)
export const DRAFT_KEEP_DAYS = 7;

// "쓰다 만 기록 있어요" 로컬 알림을 마지막 입력 뒤 며칠째에 (CLAUDE.md 6장 "2일째")
export const DRAFT_REMINDER_DAYS = 2;

// 서버·DB 가 막는 개수 (API 명세 0번 에러 표, CLAUDE.md 7장). 에러 문구와 화면 안내가 같이 쓴다
export const QUESTION_SAVE_MAX = 20; // 질문 담기
// 더 적어보기 답 한 줄 (db/003 question_answer_check 1~80자, server constants QUESTION_ANSWER_MAX)
export const QUESTION_ANSWER_MAX = 80;
// 해봤어요 답 (db/011 question_done_answer_check 1~80자, server constants QUESTION_DONE_ANSWER_MAX). TODO(기획): 길이
export const QUESTION_DONE_ANSWER_MAX = 80;
export const QA_DAILY_MAX = 5; // Q&A 하루

// 분석 (ANA-01, 기능명세서 15장 · server constants ANALYSIS_*)
export const ANALYSIS_MIN_RECORDS = 3; // 경험 + 회차 기록이 이만큼 안 되면 잠김 (서버가 locked 로 알려 줌, 안내 글자용)
export const ANALYSIS_PATTERNS_SHOWN = 3; // 처음 보이는 패턴 수. 서버는 최대 5개, 더보기로 나머지
export const ANALYSIS_EDIT_MAX = 60; // "수정할게요"로 고친 패턴·선택 기준 문장 (ANA-01b-①)
export const ANALYSIS_CRITERIA_RETRY_PER_DAY = 3; // 선택 기준 문장 '아니에요 → 새 문장' 하루 (한국 시간)
export const QA_PER_CARD_MAX = 3; // Q&A 카드당

// Q&A 질문 글자 수 (CLAUDE.md 7장 "10~100자")

// 찾아보기 검색 (EXP-03, server constants SEARCH_*): 띄어쓰기 빼고 2글자부터, 40자까지. 최근 검색어는 폰에 10개
export const SEARCH_MIN_CHARS = 2;
export const SEARCH_MAX_CHARS = 40;
export const SEARCH_RECENT_MAX = 10; // TODO(기획): 개수 명세에 없음
export const SEARCH_SEED_MAX = 8; // '내 기록에서 찾아보기' 칩 수. TODO(기획)
export const SEARCH_FEW_EXPERIENCES = 5; // 공식 활동 경험 수가 이보다 적으면 서버가 null → '경험이 아직 적어요'

// 공식 활동 검색: 2글자부터, 최대 5개 (CLAUDE.md 6장)
export const ACTIVITY_SEARCH_MIN_CHARS = 2;
export const ACTIVITY_SEARCH_MAX = 5;

// 관련 경험 한 번에 받는 개수 — 서버 기본값과 같게 (server/app/constants.py RELATED_MAX)
export const RELATED_PAGE_SIZE = 10;
// 관련 경험은 서버가 임베딩 + Claude 재정렬을 해서 느림 (12/27 첫 호출 23초) → 다른 요청(SERVER_TIMEOUT_MS)보다 길게
// 60초 넘으면 끊고 에러(다시 시도) — 빈 결과와 헷갈리지 않게. 서버는 끊겨도 계산을 끝내 캐시하므로 다시 시도는 빠름
export const RELATED_TIMEOUT_MS = 60_000;
// 분석·선택 기준 새 문장도 서버가 그 자리에서 Claude 를 불러 계산 (처음·다시 분석 때) → 관련 경험과 같은 60초
export const ANALYSIS_TIMEOUT_MS = 60_000;
// 분석 결과를 이만큼은 다시 묻지 않음 (기록 저장·다시 분석하면 그때 새로)
export const ANALYSIS_STALE_MS = 5 * 60_000;
// 그 밖의 서버 요청·Supabase 요청 시간 제한 (12/28 — 앱을 오래 켜 둔 뒤 끝없이 멈추던 문제). 넘으면 에러 + 다시 시도
export const SERVER_TIMEOUT_MS = 15_000;
export const DB_TIMEOUT_MS = 15_000;
// 서버 요청 전에 로그인 토큰을 가져오는 단계 (getSession — 만료됐으면 갱신 요청까지)
export const TOKEN_TIMEOUT_MS = 10_000;
// 이만큼 넘게 기다리면 "조금 오래 걸리고 있어요". TODO(기획): 문구·기준
export const RELATED_SLOW_NOTICE_MS = 8_000;

// 회차 기록 (REC-09a, 결정표 2 · 명세_차이 B-14). 한 일·상황 개수는 처음 기록과 같음 (DID_CHIPS_*·SITUATION_CHIPS_*)
// 지금 DB(experience_log)는 한 일 칸이 없고 감정이 정확히 1개 → DB 가 바뀔 때까지 real 저장을 막음. 바뀌면 타입 재생성 → toLogWrite 에 한 일 → true
export const LOG_SAVE_READY = false;
export const LOG_EMOTION_MAX = 2; // TODO(기획): 결정은 "감정(선택)"까지 — 개수는 명세 REC-09a-②(2개)로 둠
export const LOG_ONE_LINER_MAX = 100;

// 직접 입력 칩 한 개 길이 — 기능정의서 REC-04a-① 2~12자 (12/28). DB 검사 없음 (명세_차이 B-17)
export const CUSTOM_CHIP_MIN = 2;
export const CUSTOM_CHIP_MAX = 12;

// 질문 다시 만들기: 기록당 24시간에 1번 + 더 적어보기에 답할 때마다 1번 (API 명세 0번 QUESTION_REGEN_LIMIT)
export const QUESTION_REGEN_PER_WINDOW = 1;
export const QUESTION_REGEN_WINDOW_HOURS = 24;
// 질문 상태 (P2-T6). 저장 뒤 batch 가 없을 때·진행 중일 때 화면이 기다리는 기준
// 서버 sweep 이 batch 없는 경험을 집는 범위: 저장 뒤 72시간 안 (server/app/config.py SWEEP_MAX_AGE_H, #42). 넘으면 "질문 만들기"(regenerate)
export const QUESTION_SWEEP_MAX_AGE_HOURS = 72;
// 저장 뒤 이 시간까지 batch 가 없으면 "준비 중", 넘으면 "아직 준비 중이에요". sweep 이 5분마다라 10분. TODO(기획): 기준 시간
export const QUESTION_SLOW_NOTICE_MIN = 10;
// 준비 중일 때 다시 읽는 간격과 상한 (12/27 하영). 서버가 꺼지면 pending 에 멈출 수 있어 2분 넘으면 그만 읽고 "아직 준비 중이에요"
export const QUESTION_POLL_INTERVAL_MS = 3000;
export const QUESTION_POLL_MAX_MS = 2 * 60 * 1000;

// 닉네임: 앞뒤 공백 빼고 2~10자 + 다른 사람과 같으면 안 됨, 전화번호·이메일 모양 금지 — 전부 DB 가 막음
// (API 명세 1.7, 12/22 POL-35 로 12 → 10·중복 금지. 소윤 db/007, 명세_차이 B-02)
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 10;

// 이메일 가입 비밀번호 최소 길이 — Supabase Auth 기본값 6 (프로젝트 설정이 더 길면 서버가 weak_password). TODO(기획): 기준
export const PASSWORD_MIN = 6;

// 보관소 목록 한 쪽 (ROUTING 4.2 ARC-01 "cursor 20")
// 내 경험 가볍게 전부 읽을 때 상한 (3D 탑·알림 설정, 12/29). 넉넉히 — TODO(기획): 탑에 몇 개까지 보여줄지 (SPEC 5장 성능과 같이)
export const EXPERIENCE_BRIEF_MAX = 500;
// 보관소 3D 탑에 쌓는 블록 수 (01/02 지은 결정 11-2). 쓰다 만 기록 블록도 셈. 넘으면 "경험 더보기" → 리스트
export const TOWER_MAX_BLOCKS = 20;
export const ARCHIVE_PAGE_SIZE = 20;

// ── 기록 저장 (P2-T5a). 숫자는 전부 DB 제약에서 — db/000_soyun_record.sql 의 experience 테이블 ──
// 앱은 같은 기준으로 먼저 막는다 (DB 도 막지만, 그때는 23514 VALIDATION_FAILED). 기준이 바뀌면 DB 쪽부터 확인
export const ACTIVITY_NAME_MIN = 2; // check (char_length(activity_name) between 2 and 40)
export const ACTIVITY_NAME_MAX = 40; //   〃
export const ROLE_MIN = 2; // check (char_length(role) between 2 and 20)
export const ROLE_MAX = 20; //   〃
export const PLACE_MAX = 30; // check (char_length(place) <= 30)
export const DID_CHIPS_MIN = 1; // check (cardinality(did_chips) between 1 and 3) — 1개는 있어야 저장
export const DID_CHIPS_MAX = 3; //   〃
export const CHIP_NOTE_MAX = 80; // check (jsonb_notes_ok(did_notes, 80)) · (jsonb_notes_ok(situation_notes, 80))
export const SITUATION_CHIPS_MIN = 1; // 앱 규칙 (01/02 지은 결정 5 — DB 는 0개도 받음). 목록 칩 기준, 기타 분야는 직접 입력
export const SITUATION_CHIPS_MAX = 2; // check (cardinality(situation_chips) <= 2)
export const EMOTION_CHIPS_MAX = 2; // check (cardinality(emotion_chips) <= 2)
export const ONE_LINER_MAX = 100; // check (char_length(one_liner) <= 100)
export const OFFICIAL_PERIOD_MIN = 1; // check (official_period between 1 and 99) — 기수
export const OFFICIAL_PERIOD_MAX = 99; //   〃
// 기간 "YYYY-MM": check (period_start ~ '^\d{4}-(0[1-9]|1[0-2])$'), period_end 도 같고 period_end >= period_start
export const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

// 알림함 (N4). 한 쪽 줄 수 — 보관소와 같게. 보관 30일은 서버 NOTIFICATION_KEEP_DAYS
export const INBOX_PAGE_SIZE = 20;

// 내 프로필 편집 (N5, PRF-⑩). DB check 와 같음 (소윤 db/000:288~291). TODO(기획): 전공·학년 고르는 값 목록, 한 문장 길이
export const PROFILE_SCHOOL_MAX = 40;
export const PROFILE_MAJOR_MAX = 40;
export const PROFILE_GRADE_MAX = 10;
export const PROFILE_BIO_MAX = 100;

// Q&A (QA-02·04a·03·05, 12/29) — 서버 constants.py·db/008~010 check 와 같은 값 (choices.test 가 서버 파일과 비교)
export const QA_QUESTION_MIN = 10;
export const QA_QUESTION_MAX = 500;
export const QA_ANSWER_MIN = 1;
export const QA_ANSWER_MAX = 500;
export const HELPED_PAGE_SIZE = 20; // 도움이 된 경험 목록 (ARC-03)
export const REACH_PAGE_SIZE = 20; // 닿은 곳 이유 목록 (VAL-01)
export const REACH_PREVIEW_REASONS = 2; // 내 카드 하단에 보이는 최근 이유 (EXP-02a)
export const REACH_FREQUENT_MIN = 3; // 이유가 이만큼 있어야 '자주 언급된 점' (VAL-01-④)
export const HELPFUL_TEXT_MAX = 80; // 도움이 된 이유 '기타'
export const REPORT_NOTE_MAX = 80; // 신고 '기타'
// 작성일: 7일 안은 'N일 전', 그 뒤는 날짜 (QA-01-①)
export const QA_RELATIVE_DAYS = 7;
