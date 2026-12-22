// 글자 수·개수·기간 제한은 이 파일 한 곳에 (CLAUDE.md 14장). 화면에 숫자를 박지 않는다

// 임시 저장(폰에만) 보관 기간 (CLAUDE.md 6장, 11/09 확정)
export const DRAFT_KEEP_DAYS = 7;

// "쓰다 만 기록 있어요" 로컬 알림을 마지막 입력 뒤 며칠째에 (CLAUDE.md 6장 "2일째")
export const DRAFT_REMINDER_DAYS = 2;

// 서버·DB 가 막는 개수 (API 명세 0번 에러 표, CLAUDE.md 7장). 에러 문구와 화면 안내가 같이 쓴다
export const QUESTION_SAVE_MAX = 20; // 질문 담기
export const QA_DAILY_MAX = 5; // Q&A 하루
export const QA_PER_CARD_MAX = 3; // Q&A 카드당
