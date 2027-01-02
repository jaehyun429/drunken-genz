// 고르는 값 목록 한 곳. 분야·유형은 DB 가 이 글자 그대로만 받는다 (db/000_soyun_record.sql experience.genre·type check, CLAUDE.md 6장)
// 가운뎃점은 '·'(U+00B7). 칩 이름 안의 글자다 — "연락·섭외" 는 칩 하나
// ⚠️ 칩 이름을 바꾸면 DB 에 이미 저장된 옛 값도 같이 바꿔야 한다. 안 바꾸면 같은 칩이 두 이름으로 갈라져
//    분석(패턴)·관련 경험·질문 생성이 서로 다른 칩으로 센다. 서버도 칩 글자를 직접 쓴다 (server/app/constants.py QUESTION_DECISION_CHIPS)

// 분야 9개 (필수). experience.genre check
export const GENRES = ['행사 운영', '개발·IT', '디자인·콘텐츠', '음악·공연', '연구·실험', '교육·멘토링', '경영·마케팅', '서비스·응대', '기타'] as const;
export type Genre = (typeof GENRES)[number];

// 유형 7개 (선택). experience.type check
export const ACTIVITY_TYPES = ['동아리·학회', '팀플·공모전', '대외활동', '학생회·행사', '아르바이트', '봉사·멘토링', '수업·캡스톤'] as const;
// 유형 '기타' (01/02 결정 7, B-05). DB check 에 아직 없어 저장이 거부됨 → 숨김
// 켜는 순서: 소윤 DB check 에 '기타' 추가 → ACTIVITY_TYPES 에 '기타'를 넣고 이 두 줄과 activityTypeOptions 를 지움 (choices.test 가 DB 와 비교)
export const ACTIVITY_TYPE_OTHER = '기타';
export const ACTIVITY_TYPE_OTHER_READY: boolean = false;
export type ActivityType = (typeof ACTIVITY_TYPES)[number] | typeof ACTIVITY_TYPE_OTHER;
export const activityTypeOptions = (otherReady = ACTIVITY_TYPE_OTHER_READY): readonly ActivityType[] => (otherReady ? [...ACTIVITY_TYPES, ACTIVITY_TYPE_OTHER] : ACTIVITY_TYPES);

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
// 직접 입력 (12/27 지은님 프로토타입 REC-04·06 "+ 직접 입력"):
//   한 일 → experience.custom_chips (서버가 did_chips 와 합쳐 읽음). 상황·감정 → situation_chips·emotion_chips 에 글자 그대로
// 직접 입력은 2~12자 + 연락처 검사 (REC-04a-①, useDirectChip). TODO(기획): 부적절어 기준(B-17), 한 일을 직접 입력만 골랐을 때 (DB did_chips 1개 이상 → B-06)

// 분야에 맞는 한 일 칩 (공통 + 분야별). 분야를 안 골랐으면 빈 목록 — 분야부터 고르게
export function didChipsFor(genre: Genre | null): readonly string[] {
  return genre ? [...COMMON_DID_CHIPS, ...DID_CHIPS_BY_GENRE[genre]] : [];
}

// 상황이 없었을 때 고르는 칩 (01/02 지은 결정 2·5). 모든 분야 공통, 다른 상황 칩과 같이 못 고름 (fields.ts toggleSituation)
// TODO(기획): 문구·동작 확인 중. 서버는 아직 이 글자도 상황으로 읽음 (명세_차이 B-25)
export const NO_SITUATION_CHIP = '특별한 일 없었어요';

// 분야에 맞는 상황 칩 (분야별 + "특별한 일 없었어요")
export function situationChipsFor(genre: Genre | null): readonly string[] {
  return genre ? [...SITUATION_CHIPS_BY_GENRE[genre], NO_SITUATION_CHIP] : [];
}

export function situationIsFreeInput(genre: Genre | null): boolean {
  return !!genre && SITUATION_FREE_INPUT_GENRES.includes(genre);
}

// 조건(5단계) 칸 이름 — docs/앱_기록_저장_안내.md "{ scale, method, my_role, autonomy }"
export const CONDITION_KEYS = ['scale', 'method', 'my_role', 'autonomy'] as const;
export type ConditionKey = (typeof CONDITION_KEYS)[number];

// 조건 값 (지은님 프로토타입 REC-05, 12/27). 축마다 여러 개 고를 수 있음. 저장은 { scale: ['6~15명'], ... } 글자 그대로
// 규모는 '6명 이상'처럼 넓은 구간을 쓰지 않음 (REC-05-②)
export const CONDITION_LABELS: Record<ConditionKey, string> = { scale: '규모', method: '방식', my_role: '내 역할', autonomy: '자율성' };
export const CONDITION_VALUES: Record<ConditionKey, readonly string[]> = {
  scale: ['혼자', '2~5명', '6~15명', '16명 이상'],
  method: ['대면', '비대면', '혼합'],
  my_role: ['총괄', '파트 담당', '팀원'],
  autonomy: ['정해진 틀', '일부 자율', '스스로 설계'],
};

// 한 줄 문장 틀 (REC-07-①). 고르면 입력창에 앞부분이 채워짐. '~했지만 ~했어' 가 양가감정
export const ONE_LINER_TEMPLATES = ['~할 때 ~해서 좋았어', '~했지만 ~했어', '다음엔 ~해보고 싶어'] as const;
export type OneLinerTemplate = (typeof ONE_LINER_TEMPLATES)[number];

// 반응 (남의 카드, EXP-02-⑥, 기능명세서 12/28): 도움이 됐어요 / 관련성이 부족해요
// 서버·DB(#51 db/011)는 옛 세 개("나도 그랬어"·"나는 반대였어"·"다른 상황이었어")도 받지만 앱은 명세 두 개만 보냄 (명세_차이 B-07)
export const REACTION_CHIPS = ['도움이 됐어요', '관련성이 부족해요'] as const;
// 도움이 된 이유 라디오 5개 (QA-03-①, POL-14). 글자 그대로 저장 — 서버 HELPFUL_CHIPS·db/009 check 와 같아야 함 (choices.test)
export const HELPFUL_CHIPS = [
  '비슷한 상황에서 어떻게 판단할지 알게 됐어요',
  '바로 해볼 수 있는 방법을 얻었어요',
  '몰랐던 사정(인원·기간·비용 등)을 알게 됐어요',
  '내 경험과 비교해볼 수 있었어요',
  '기타',
] as const;
export const HELPFUL_OTHER = '기타'; // 이것만 글 필수 (QA-03-②)
// 신고 사유 4개 (QA-05-①, POL-16). 서버 REPORT_REASONS·db/010 check 와 같아야 함
export const REPORT_REASONS = ['부적절하거나 불쾌한 내용', '연락처·개인정보 요구', '홍보·광고', '기타'] as const;
export const REPORT_OTHER = '기타';

// 작성자에게 개수로 보이는 긍정 반응 (server constants REACTION_HELPFUL)
// 카드의 '도움이 됐어요' = 반응 + 담기 (POL-36). Q&A 답변의 👍 도 글자는 같지만 담기가 아님 (answerHelpful)
export const REACTION_HELPFUL = '도움이 됐어요';
export const REACTION_LESS = '관련성이 부족해요'; // 반응만, 담기 없음
