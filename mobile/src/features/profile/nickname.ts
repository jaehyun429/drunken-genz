// 닉네임 앱 쪽 검사 (P2-T3b). 글자 수만 — 연락처 모양·중복은 DB 가 막고 AppError 로 온다 (DB_CONSTRAINTS, NICKNAME_TAKEN)
import { AppError } from '@/api/AppError';
import { NICKNAME_MAX, NICKNAME_MIN } from '@/constants/limits';

// 저장할 값: 앞뒤 공백을 빼고 가운데 공백은 한 칸으로, 한글은 완성형(NFC)으로. 글자 수도 이 값으로 셈 (DB 도 btrim + char_length)
export function normalizeNickname(input: string): string {
  return input.normalize('NFC').trim().replace(/\s+/g, ' ');
}

// 같은 닉네임인지 견주는 값 (POL-35, 확정표 26.1): 띄어쓰기·영문 대소문자만 다르면 같음
// 실제로 막는 건 DB unique — 지금은 가운데 공백을 안 무시함 (TODO(소윤): 팀_질문 S-16)
export function nicknameKey(input: string): string {
  return normalizeNickname(input).replace(/\s/g, '').toLowerCase();
}

// 닉네임 칸 아래 안내
export const NICKNAME_RULE = '띄어쓰기나 대소문자만 다르면 같은 닉네임으로 봐요';

// 문제 없으면 null, 있으면 서버를 부르지 않고 같은 모양의 AppError
export function nicknameProblem(input: string): AppError | null {
  const length = [...normalizeNickname(input)].length; // 한글·이모지도 한 글자로
  if (length < NICKNAME_MIN || length > NICKNAME_MAX) {
    return new AppError('VALIDATION_FAILED', `닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자`, {
      details: { field: 'nickname', reason: 'nickname_length', min: NICKNAME_MIN, max: NICKNAME_MAX, length },
    });
  }
  return null;
}
