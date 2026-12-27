// 고르는 값 목록 한 곳. DB 가 이 글자 그대로만 받는다 (db/000_soyun_record.sql experience.genre·type check, CLAUDE.md 6장)
// 가운뎃점은 '·'. 글자를 바꾸면 DB 가 거부하므로 db 쪽과 같이 바꾼다

// 분야 9개 (필수). experience.genre check
export const GENRES = ['행사 운영', '개발·IT', '디자인·콘텐츠', '음악·공연', '연구·실험', '교육·멘토링', '경영·마케팅', '서비스·응대', '기타'] as const;
export type Genre = (typeof GENRES)[number];

// 유형 7개 (선택). experience.type check
export const ACTIVITY_TYPES = ['동아리·학회', '팀플·공모전', '대외활동', '학생회·행사', '아르바이트', '봉사·멘토링', '수업·캡스톤'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

// 주로 한 일·상황·감정 칩 목록: TODO(기획) — 피그마 칩 목록을 받으면 여기에 (하영이 지은님께 받기로, 12/27).
// DB 는 칩 글자를 검사하지 않고 개수만 막는다. 그때까지 기록 stub 은 자유 입력

// 조건(5단계) 칸 이름 — docs/앱_기록_저장_안내.md "{ scale, method, my_role, autonomy }". 값 목록은 TODO(기획)
export const CONDITION_KEYS = ['scale', 'method', 'my_role', 'autonomy'] as const;
export type ConditionKey = (typeof CONDITION_KEYS)[number];
