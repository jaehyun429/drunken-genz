// 이메일 로그인·가입 로직 (P2-A, 12/27) — 화면 모양과 분리 (ROADMAP 2.9). view 는 screens/LoginScreen
// 로그인/가입 전환 · 입력 검사 · 보내는 중 막기 · 결과(로그인됨 → 가드가 이동 / 확인 메일 보냄) · 에러 코드
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { isAppError } from '@/api';
import { emailProblem, passwordProblem } from '@/auth/emailAuth';
import { useSession } from '@/auth/session';
import { ERROR_MESSAGES, type ErrorCode } from '@/constants/errors';

// reset = 비밀번호 찾기 (이메일만 받고 재설정 메일을 보냄, 01/02)
export type AuthMode = 'login' | 'signup' | 'reset';

export function useEmailAuth() {
  const session = useSession();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<AuthMode>(params.mode === 'reset' ? 'reset' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null);
  const [checkEmailSentTo, setCheckEmailSentTo] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const problems = { email: emailProblem(email), password: mode === 'reset' ? null : passwordProblem(password) };
  const canSubmit = !submitting && !problems.email && !problems.password;

  const submit = async () => {
    setTouched(true);
    if (!canSubmit) return;
    setSubmitting(true);
    setErrorCode(null);
    try {
      if (mode === 'reset') {
        await session.requestPasswordReset(email);
        setResetSentTo(email.trim());
      } else if (mode === 'login') await session.signInWithEmail(email, password);
      else if ((await session.signUpWithEmail(email, password)) === 'checkEmail') setCheckEmailSentTo(email.trim());
    } catch (e) {
      setErrorCode(isAppError(e) ? e.code : 'UNKNOWN');
    } finally {
      setSubmitting(false);
    }
  };

  const change = (next: AuthMode) => {
    setMode(next);
    setErrorCode(null);
    setCheckEmailSentTo(null);
    setResetSentTo(null);
    setTouched(false);
  };

  return {
    mode,
    switchMode: () => change(mode === 'login' ? 'signup' : 'login'),
    openReset: () => change('reset'),
    resetSentTo,
    email,
    setEmail,
    password,
    setPassword,
    // 손대기 전엔 입력 안내를 안 띄움
    problems: touched ? problems : { email: null, password: null },
    canSubmit,
    submitting,
    submit,
    errorText: errorCode ? ERROR_MESSAGES[errorCode] : null,
    // 이미 가입 → 로그인으로 바꾸는 버튼을 보여줄지
    suggestLogin: errorCode === 'AUTH_EMAIL_TAKEN',
    checkEmailSentTo,
    backToLogin: () => {
      change('login');
      setPassword('');
    },
  };
}
