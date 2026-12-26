// 닉네임 앱 쪽 검사 (P2-T3b). 글자 수만 — 연락처 모양은 DB 제약(profile_nickname_no_contact)이 막고 AppError 로 온다
import { AppError } from '@/api/AppError';
import { NICKNAME_MAX, NICKNAME_MIN } from '@/constants/limits';

// DB 와 같은 기준: 앞뒤 공백을 뺀 글자 수 (btrim + char_length). 보낼 값도 뺀 값
export function normalizeNickname(input: string): string {
  return input.trim();
}

// 문제 없으면 null, 있으면 서버를 부르지 않고 같은 모양의 AppError
export function nicknameProblem(input: string): AppError | null {
  const length = [...normalizeNickname(input)].length; // 한글·이모지도 한 글자로
  if (length < NICKNAME_MIN || length > NICKNAME_MAX) {
    return new AppError('VALIDATION_FAILED', `닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자`, {
      details: { field: 'nickname', min: NICKNAME_MIN, max: NICKNAME_MAX, length },
    });
  }
  return null;
}
