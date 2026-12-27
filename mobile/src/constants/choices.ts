// 고르는 값 목록 한 곳. 분야·유형은 DB 가 이 글자 그대로만 받는다 (db/000_soyun_record.sql experience.genre·type check, CLAUDE.md 6장)
// 가운뎃점은 '·'(U+00B7). 칩 이름 안의 글자다 — "연락·섭외" 는 칩 하나
// ⚠️ 칩 이름을 바꾸면 DB 에 이미 저장된 옛 값도 같이 바꿔야 한다. 안 바꾸면 같은 칩이 두 이름으로 갈라져
//    분석(패턴)·관련 경험·질문 생성이 서로 다른 칩으로 센다. 서버도 칩 글자를 직접 쓴다 (server/app/constants.py QUESTION_DECISION_CHIPS)

// 분야 9개 (필수). experience.genre check
export const GENRES = ['행사 운영', '개발·IT', '디자인·콘텐츠', '음악·공연', '연구·실험', '교육·멘토링', '경영·마케팅', '서비스·응대', '기타'] as const;
export type Genre = (typeof GENRES)[number];

// 유형 7개 (선택). experience.type check
export const ACTIVITY_TYPES = ['동아리·학회', '팀플·공모전', '대외활동', '학생회·행사', '아르바이트', '봉사·멘토링', '수업·캡스톤'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

// ── 칩 (지은님 기획, 12/27 하영 전달) ──
// DB 는 칩 글자를 검사하지 않고 개수만 막는다 (한 일 1~3, 상황 ≤2, 감정 ≤2 — limits.ts). 목록 밖 값은 앱이 막는다
// 개수는 기획 문서에 없어서 DB 기준

// 주로 한 일 — 모든 분야에 같이 보이는 공통
export const COMMON_DID_CHIPS = ['기획하기', '일정 조율', '문제 해결', '기록·정리', '설명·안내', '발표하기'] as const;

// 주로 한 일 — 분야별 (공통 뒤에 붙음). 기타는 공통만
export const DID_CHIPS_BY_GENRE: Record<Genre, readonly string[]> = {
  '행사 운영': ['현장 운영', '인원 배치', '연락·섭외', '예산·물품 관리', '시상·진행'],
  '개발·IT': ['기능 구현', '설계', '배포', '디버깅', 'AI 도구 활용'],
  '디자인·콘텐츠': ['시각물 제작', '콘텐츠 기획', '촬영·편집', '작업물 수합'],
  '음악·공연': ['연주', '보컬', '작곡·편곡', '합주', '무대 준비'],
  '연구·실험': ['실험 설계', '데이터 분석', '문헌 조사', '결과 정리'],
  '교육·멘토링': ['수업 진행', '개별 지도', '교안 준비', '질문 응대'],
  '경영·마케팅': ['시장 조사', '기업 컨택', '전략 기획', '데이터 정리'],
  '서비스·응대': ['고객 응대', '안내', '반복 업무', '운영 보조'],
  기타: [],
};

// 상황 — 분야별. 기타는 목록 없이 직접 입력만 (SITUATION_FREE_INPUT_GENRES)
export const SITUATION_CHIPS_BY_GENRE: Record<Genre, readonly string[]> = {
  '행사 운영': ['연락 차질', '당일 누락·변경', '인원 공백', '예산 초과', '혼잡'],
  '개발·IT': ['처음 쓰는 기술', '기한 압박', '막힘·오류', '범위 축소', '피드백 반영'],
  '디자인·콘텐츠': ['마감 임박', '방향 충돌', '피드백 반복', '새 형식 시도'],
  '음악·공연': ['무대 실수', '관객 반응', '합주 의견 차이', '연습 시간 부족'],
  '연구·실험': ['예측 실패', '재실험', '원인 추적', '장비·환경 제약'],
  '교육·멘토링': ['이해 속도 차이', '정해진 교안', '흥미 저하', '수업 방식 변경'],
  '경영·마케팅': ['거절·무응답', '일정 지연', '의견 충돌', '성과 압박'],
  '서비스·응대': ['돌발 질문', '혼잡', '반복', '컴플레인'],
  기타: [],
};
export const SITUATION_FREE_INPUT_GENRES: readonly Genre[] = ['기타'];

// 감정 — 분야 상관없이. 직접 입력도 됨 (EMOTION_FREE_INPUT)
export const EMOTION_CHIPS = ['좋았다', '뿌듯했다', '재밌었다', '힘들었다', '부담됐다', '아쉬웠다', '당황했다', '지루했다', '아직 모르겠다'] as const;
export const EMOTION_FREE_INPUT = true;
// TODO(기획): 양가감정 문장 틀, 감정 외 칸(한 일·기타 아닌 분야의 상황)의 직접 입력 허용 여부 — 지은님께 묻는 중 (12/27)

// 분야에 맞는 한 일 칩 (공통 + 분야별). 분야를 안 골랐으면 빈 목록 — 분야부터 고르게
export function didChipsFor(genre: Genre | null): readonly string[] {
  return genre ? [...COMMON_DID_CHIPS, ...DID_CHIPS_BY_GENRE[genre]] : [];
}

export function situationChipsFor(genre: Genre | null): readonly string[] {
  return genre ? SITUATION_CHIPS_BY_GENRE[genre] : [];
}

export function situationIsFreeInput(genre: Genre | null): boolean {
  return !!genre && SITUATION_FREE_INPUT_GENRES.includes(genre);
}

// 조건(5단계) 칸 이름 — docs/앱_기록_저장_안내.md "{ scale, method, my_role, autonomy }". 값 목록은 TODO(기획)
export const CONDITION_KEYS = ['scale', 'method', 'my_role', 'autonomy'] as const;
export type ConditionKey = (typeof CONDITION_KEYS)[number];
