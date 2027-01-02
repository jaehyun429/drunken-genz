// 이메일 가입·로그인 규칙 (P2-A, 12/27 하영 — 팀 베타용). 순수 함수 — emailAuth.test.ts
// 세션 Provider(session.tsx)가 Supabase Auth 를 부르고, 에러는 여기서 앱 에러 코드로 바꾼다 (문구는 errors.ts)
import { PASSWORD_MIN } from '@/constants/limits';

import { AppError } from '@/api/AppError';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 재설정 메일의 링크가 돌아오는 주소 (ROUTING 4.1). Supabase → Authentication → URL Configuration → Redirect URLs 에 똑같이 있어야 한다 (팀_질문 재현 절)
// 스킴은 app.json 의 scheme 과 같아야 함 (emailAuth.test.ts 가 비교)
export const PASSWORD_RESET_REDIRECT = 'drunkengenz://reset-password';

export function emailProblem(email: string): string | null {
  return EMAIL.test(email.trim()) ? null : '이메일 모양이 아니에요';
}

export function passwordProblem(password: string): string | null {
  return password.length >= PASSWORD_MIN ? null : `비밀번호는 ${PASSWORD_MIN}자 이상`;
}

// supabase-js AuthError 비슷한 모양 (code·status·message·name)
type AuthErrorLike = { code?: string | null; status?: number | null; message?: string | null; name?: string | null };

export function fromAuthError(error: unknown): AppError {
  const e = (error ?? {}) as AuthErrorLike;
  const code = e.code ?? '';
  const message = e.message ?? '';
  // 재설정 링크로 만든 세션이 없거나 끝남
  if (e.name === 'AuthSessionMissingError') return new AppError('AUTH_RESET_LINK_INVALID', message);
  // 네트워크가 끊김 (supabase-js: AuthRetryableFetchError, status 0)
  if (e.name === 'AuthRetryableFetchError' || e.status === 0) return new AppError('NETWORK', message);
  switch (code) {
    case 'invalid_credentials':
      return new AppError('AUTH_INVALID_CREDENTIALS', message);
    case 'user_already_exists':
    case 'email_exists':
      return new AppError('AUTH_EMAIL_TAKEN', message);
    case 'email_not_confirmed':
      return new AppError('AUTH_EMAIL_NOT_CONFIRMED', message);
    case 'weak_password':
      return new AppError('AUTH_WEAK_PASSWORD', message);
    case 'same_password':
      return new AppError('AUTH_SAME_PASSWORD', message);
    // 재설정 링크: 만료·이미 씀·다른 폰에서 받은 메일(이 폰에 짝이 되는 값이 없음)
    case 'otp_expired':
    case 'flow_state_expired':
    case 'flow_state_not_found':
    case 'bad_code_verifier':
    case 'pkce_code_verifier_not_found':
      return new AppError('AUTH_RESET_LINK_INVALID', message);
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return new AppError('AUTH_RATE_LIMIT', message);
    case 'signup_disabled':
    case 'email_provider_disabled':
      return new AppError('AUTH_SIGNUP_DISABLED', message);
    case 'email_address_invalid':
      return new AppError('VALIDATION_FAILED', message, { details: { field: 'email' } });
    default:
      return new AppError('UNKNOWN', `${code || e.status || ''} ${message}`.trim());
  }
}

// 가입 결과: 바로 로그인됨 / 확인 메일 보냄 (Supabase "Confirm email" 이 켜져 있으면)
export type SignUpResult = 'signedIn' | 'checkEmail';

// supabase.auth.signUp 응답 → 결과. 메일 확인이 켜져 있으면 이미 가입된 이메일도 에러 없이
// identities 가 빈 가짜 user 를 준다 (가입 여부를 숨기려고) → 이미 가입으로 바꿈
export function signUpOutcome(data: { session: unknown; user: { identities?: unknown[] | null } | null }): SignUpResult {
  if (data.session) return 'signedIn';
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new AppError('AUTH_EMAIL_TAKEN', 'identities 비어 있음');
  return 'checkEmail';
}
