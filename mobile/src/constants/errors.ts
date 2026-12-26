// 에러 코드 한 곳 (CLAUDE.md 14장, ROUTING 6장). 화면은 code 만 보고 문구를 고른다
// 에러가 서버에서 왔는지 DB 에서 왔는지는 화면이 모른다 — src/api 가 둘 다 AppError { code } 로 바꿔 올린다

import { QA_DAILY_MAX, QA_PER_CARD_MAX, QUESTION_SAVE_MAX } from './limits';

// 서버 코드: API 명세 0번 = server/app/errors.py ERROR_HTTP 와 같은 14개. 서버에 추가되면 여기도 추가
export const SERVER_ERROR_CODES = [
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'VALIDATION_FAILED',
  'VERSION_CONFLICT',
  'PUBLISH_PREVIEW_STALE',
  'QUESTION_REGEN_LIMIT',
  'QUESTION_SAVE_LIMIT',
  'QA_DAILY_LIMIT',
  'QA_PER_CARD_LIMIT',
  'HELPFUL_ALREADY_SENT',
  'PROFILE_VERIFICATION_REQUIRED',
  'AI_UNAVAILABLE',
  'INTERNAL',
] as const;

// 앱 전용 코드: 서버는 절대 안 보냄. 명세 목록과 섞이지 않게 따로 둔다
//   NETWORK   오프라인·타임아웃·JSON 이 아닌 응답(ngrok 안내 화면 등)
//   UNKNOWN   처음 보는 코드·형식 (응답 호환 규칙: 모르는 값은 기본 처리)
//   DUPLICATE DB 23505 같은 id 이미 있음. 회차 기록은 이걸 성공으로 처리 (docs/앱_기록_저장_안내.md)
export const APP_ERROR_CODES = ['NETWORK', 'UNKNOWN', 'DUPLICATE'] as const;

export type ServerErrorCode = (typeof SERVER_ERROR_CODES)[number];
export type AppErrorCode = (typeof APP_ERROR_CODES)[number];
export type ErrorCode = ServerErrorCode | AppErrorCode;

export function isServerErrorCode(value: unknown): value is ServerErrorCode {
  return typeof value === 'string' && (SERVER_ERROR_CODES as readonly string[]).includes(value);
}

// TODO(기획): 문구 전부 임시. 확정되면 여기만 바꾼다. AI_UNAVAILABLE 은 화면이 조용히 넘어가므로 거의 안 보임
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  UNAUTHENTICATED: '다시 로그인해 주세요',
  FORBIDDEN: '볼 수 없는 내용이에요',
  NOT_FOUND: '볼 수 없는 내용이에요',
  VALIDATION_FAILED: '입력한 내용을 다시 확인해 주세요',
  VERSION_CONFLICT: '다른 곳에서 고쳐졌어요. 다시 불러올게요',
  PUBLISH_PREVIEW_STALE: '공개 내용이 바뀌었어요. 미리보기를 다시 확인해 주세요',
  QUESTION_REGEN_LIMIT: '질문은 조금 뒤에 다시 만들 수 있어요',
  QUESTION_SAVE_LIMIT: `질문은 ${QUESTION_SAVE_MAX}개까지 담을 수 있어요`,
  QA_DAILY_LIMIT: `질문은 하루 ${QA_DAILY_MAX}개까지 남길 수 있어요`,
  QA_PER_CARD_LIMIT: `이 경험에는 질문을 ${QA_PER_CARD_MAX}개까지 남길 수 있어요`,
  HELPFUL_ALREADY_SENT: '이미 도움이 된 이유를 보냈어요',
  PROFILE_VERIFICATION_REQUIRED: '학교 인증 후 프로필 공개를 쓸 수 있어요',
  AI_UNAVAILABLE: '잠시 후 다시 시도해 주세요',
  INTERNAL: '문제가 생겼어요. 잠시 후 다시 시도해 주세요',
  NETWORK: '인터넷 연결을 확인해 주세요',
  UNKNOWN: '문제가 생겼어요. 잠시 후 다시 시도해 주세요',
  DUPLICATE: '이미 저장됐어요',
};
