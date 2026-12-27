// 이메일 로그인·가입 규칙 (P2-A)
import { describe, expect, it } from '@jest/globals';

import { emailProblem, fromAuthError, passwordProblem, signUpOutcome } from './emailAuth';

describe('이메일 로그인·가입', () => {
  it('입력 검사', () => {
    expect(emailProblem('a@b.co')).toBeNull();
    expect(emailProblem(' a@b.co ')).toBeNull();
    expect(emailProblem('a@b')).not.toBeNull();
    expect(passwordProblem('12345')).not.toBeNull();
    expect(passwordProblem('123456')).toBeNull();
  });

  it('Supabase 에러 → 앱 코드 (비밀번호 틀림·이미 가입·메일 미확인·네트워크)', () => {
    expect(fromAuthError({ code: 'invalid_credentials', status: 400 }).code).toBe('AUTH_INVALID_CREDENTIALS');
    expect(fromAuthError({ code: 'user_already_exists' }).code).toBe('AUTH_EMAIL_TAKEN');
    expect(fromAuthError({ code: 'email_not_confirmed' }).code).toBe('AUTH_EMAIL_NOT_CONFIRMED');
    expect(fromAuthError({ code: 'weak_password' }).code).toBe('AUTH_WEAK_PASSWORD');
    expect(fromAuthError({ code: 'over_email_send_rate_limit' }).code).toBe('AUTH_RATE_LIMIT');
    expect(fromAuthError({ name: 'AuthRetryableFetchError', status: 0 }).code).toBe('NETWORK');
    expect(fromAuthError({ code: 'something_new' }).code).toBe('UNKNOWN');
  });

  it('가입 결과: 세션 있으면 로그인됨, 없으면 확인 메일, identities 빈 가짜 user 면 이미 가입', () => {
    expect(signUpOutcome({ session: {}, user: { identities: [{}] } })).toBe('signedIn');
    expect(signUpOutcome({ session: null, user: { identities: [{}] } })).toBe('checkEmail');
    expect(() => signUpOutcome({ session: null, user: { identities: [] } })).toThrow(expect.objectContaining({ code: 'AUTH_EMAIL_TAKEN' }));
  });
});
