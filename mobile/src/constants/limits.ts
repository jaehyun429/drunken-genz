// 글자 수·개수·기간 제한은 이 파일 한 곳에 (CLAUDE.md 14장). 화면에 숫자를 박지 않는다

// 임시 저장(폰에만) 보관 기간 (CLAUDE.md 6장, 11/09 확정)
export const DRAFT_KEEP_DAYS = 7;

// "쓰다 만 기록 있어요" 로컬 알림을 마지막 입력 뒤 며칠째에 (CLAUDE.md 6장 "2일째")
export const DRAFT_REMINDER_DAYS = 2;

// 서버·DB 가 막는 개수 (API 명세 0번 에러 표, CLAUDE.md 7장). 에러 문구와 화면 안내가 같이 쓴다
export const QUESTION_SAVE_MAX = 20; // 질문 담기
export const QA_DAILY_MAX = 5; // Q&A 하루
export const QA_PER_CARD_MAX = 3; // Q&A 카드당

// Q&A 질문 글자 수 (CLAUDE.md 7장 "10~100자")
export const QA_TEXT_MIN = 10;
export const QA_TEXT_MAX = 100;

// 공식 활동 검색: 2글자부터, 최대 5개 (CLAUDE.md 6장)
export const ACTIVITY_SEARCH_MIN_CHARS = 2;
export const ACTIVITY_SEARCH_MAX = 5;

// 질문 다시 만들기: 기록당 24시간에 1번 + 더 적어보기에 답할 때마다 1번 (API 명세 0번 QUESTION_REGEN_LIMIT)
export const QUESTION_REGEN_PER_WINDOW = 1;
export const QUESTION_REGEN_WINDOW_HOURS = 24;

// 닉네임: 앞뒤 공백 빼고 2~10자 + 다른 사람과 같으면 안 됨, 전화번호·이메일 모양 금지 — 전부 DB 가 막음
// (API 명세 1.7, 12/22 POL-35 로 12 → 10·중복 금지. 소윤 db/007, 명세_차이 B-02)
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 10;

// 보관소 목록 한 쪽 (ROUTING 4.2 ARC-01 "cursor 20")
export const ARCHIVE_PAGE_SIZE = 20;
